import {
  ConversionPostbackStatus,
} from '../../../database/entities/conversion-postback.entity.js';
import { ApiCallType } from '../../../database/entities/api-call-log.entity.js';
import { maskPhone, daysAgo } from './postback-register.js';
import { resolveRangeBounds } from '../../../common/zoned-day.js';
import { filterCampaignsByMarket } from './campaign-market.js';
import { resolveUserScope as resolveUserScopeShared } from './user-scope.js';
import {
  listPostbacks as listPostbacksImpl,
  getPostbackById as getPostbackByIdImpl,
} from './postback-list.js';
import {
  getDayReport as getDayReportImpl,
  streamDayReportCsv as streamDayReportCsvImpl,
} from './postback-day-report-query.js';
import { applyCampaignScope, applyCreatedAtRange as applyLogCreatedAtRange } from '../../../common/helpers/log-query.js';

export function createPostbackQuery(deps) {
  const {
    getPostbackRepo,
    getVendorRepo,
    getVisitRepo,
    getCampaignRepo,
    getVisitEventRepo,
    getApiCallLogRepo,
    getTrackingRepo,
  } = deps;

  const resolveUserScope = (userId) =>
    resolveUserScopeShared({ userId, getCampaignRepo, getVendorRepo });

  const queryCtx = () => ({
    resolveUserScope,
    assertPostbackAccess,
    serializePostback,
    applyCreatedAtRange,
    applyUserScope,
    getPostbackRepo,
    getVendorRepo,
    getVisitRepo,
    getCampaignRepo,
    getVisitEventRepo,
    getApiCallLogRepo,
    getTrackingRepo,
  });

  const assertPostbackAccess = async (row, userId) => {
    const { campaignIds, vendorIds } = await resolveUserScope(userId);
    const okCampaign =
      row.campaignId && campaignIds.includes(Number(row.campaignId));
    const okVendor = row.vendorId && vendorIds.includes(Number(row.vendorId));
    if (!okCampaign && !okVendor) {
      const err = new Error('Postback not found');
      err.statusCode = 404;
      throw err;
    }
  };

  const serializePostback = (row, vendorMap = {}, campaignMap = {}) => {
    const vendor = row.vendorId ? vendorMap[row.vendorId] : null;
    const campaign = row.campaignId ? campaignMap[row.campaignId] : null;
    return {
      id: row.id,
      msisdn: maskPhone(row.msisdn),
      status: row.status,
      operatorStatus: row.operatorStatus || null,
      chargeAmount: row.chargeAmount ?? null,
      chargeStatus: row.chargeStatus ?? null,
      clickId: row.clickId,
      rcid: row.rcid,
      campid: row.campid,
      trackingCampid: row.trackingCampid,
      campaignId: row.campaignId,
      campaignName: campaign?.name || null,
      campaignTrackingId: campaign?.trackingId || null,
      vendorId: row.vendorId,
      vendorName: vendor?.name || null,
      vendorCode: vendor?.code || null,
      visitId: row.visitId,
      offerCode: row.offerCode,
      postbackUrl: row.postbackUrl,
      httpStatus: row.httpStatus,
      responseBody: row.responseBody,
      errorMessage: row.errorMessage,
      sentAt: row.sentAt,
      delayedChecksubStatus: row.delayedChecksubStatus || null,
      delayedChecksubScheduledAt: row.delayedChecksubScheduledAt || null,
      delayedChecksubExecutedAt: row.delayedChecksubExecutedAt || null,
      delayedChecksubOutcome: row.delayedChecksubOutcome || null,
      delayedChecksubResponse: row.delayedChecksubResponse || null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  };

  /**
   * Date chips mean activity in this window, not "row first inserted today".
   * Operator callbacks (unrenewed, parking, unsub) update an existing MSISDN row
   * and only bump updatedAt. Filtering createdAt alone hides those hits even
   * though the callback mix counted them from today's api_call_logs.
   */
  const applyCreatedAtRange = (qb, alias, query = {}) => {
    const { from, to } = resolveRangeBounds({
      from: query.from,
      to: query.to,
      timezone: query.timezone,
    });
    if (from && to) {
      qb.andWhere(`${alias}.createdAt BETWEEN :from AND :to`, { from, to });
    } else if (from) {
      qb.andWhere(`${alias}.createdAt >= :from`, { from });
    } else if (to) {
      qb.andWhere(`${alias}.createdAt <= :to`, { to });
    }
    return { from, to };
  };

  const emptySummary = () => ({
    msisdnResolved: 0,
    postbacksCreated: 0,
    pending: 0,
    received: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    heFailCg: 0,
    callbacksReceived: 0,
    byOperatorStatus: [],
    byVendor: [],
    since: daysAgo(30).toISOString(),
  });

  const getSummary = async (userId, query = {}) => {
    const { campaignIds, vendorIds, vendors, campaigns } =
      await resolveUserScope(userId);
    if (!campaignIds.length && !vendorIds.length) {
      return emptySummary();
    }

    const campaignIdFilter = parseInt(query.campaignId, 10);
    const vendorIdFilter = query.vendorId
      ? parseInt(query.vendorId, 10)
      : null;
    const offerCodeFilter = String(query.offerCode || '').trim();
    const scopedCampaigns = filterCampaignsByMarket(campaigns, query);
    const scopedCampaignIds = scopedCampaigns.map((c) => c.id);
    const askedForCampaign = Number.isFinite(campaignIdFilter) && campaignIdFilter > 0;
    if (askedForCampaign && scopedCampaignIds.length === 0) {
      return emptySummary();
    }

    if (scopedCampaignIds.length === 0 && !vendorIds.length) {
      return emptySummary();
    }

    const days = Math.min(Math.max(Number(query.days) || 30, 1), 365);
    const hasExplicitRange = Boolean(query.from || query.to);
    const { from, to } = hasExplicitRange
      ? resolveRangeBounds({
          from: query.from,
          to: query.to,
          timezone: query.timezone,
        })
      : { from: daysAgo(days), to: undefined };
    const since = from || daysAgo(days);
    const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));

    let msisdnResolved = 0;
    let heFailCg = 0;
    if (scopedCampaignIds.length) {
      const visitQ = getVisitRepo()
        .createQueryBuilder('v')
        .where('v.campaignId IN (:...scopedCampaignIds)', { scopedCampaignIds })
        .andWhere('v.phone IS NOT NULL')
        .andWhere("v.phone <> ''")
        .andWhere('v.createdAt >= :since', { since });
      if (to) visitQ.andWhere('v.createdAt <= :until', { until: to });
      if (vendorIdFilter && !Number.isNaN(vendorIdFilter)) {
        visitQ.andWhere('v.vendorId = :vendorIdFilter', { vendorIdFilter });
      }
      msisdnResolved = await visitQ.getCount();

      const failQ = getApiCallLogRepo().createQueryBuilder('l');
      applyCampaignScope(failQ, 'l', scopedCampaignIds);
      failQ
        .andWhere('l.callType = :heRedirect', {
          heRedirect: ApiCallType.HE_REDIRECT,
        })
        .andWhere('l.success = :fail', { fail: false });
      applyLogCreatedAtRange(failQ, 'l', since, to);
      heFailCg = await failQ.getCount();
    }

    const pbQ = getPostbackRepo()
      .createQueryBuilder('p')
      .where('p.createdAt >= :since', { since });
    if (to) pbQ.andWhere('p.createdAt <= :until', { until: to });
    if (scopedCampaignIds.length && vendorIds.length) {
      pbQ.andWhere(
        '(p.campaignId IN (:...scopedCampaignIds) OR p.vendorId IN (:...vendorIds))',
        { scopedCampaignIds, vendorIds },
      );
    } else if (scopedCampaignIds.length) {
      pbQ.andWhere('p.campaignId IN (:...scopedCampaignIds)', { scopedCampaignIds });
    } else {
      pbQ.andWhere('p.vendorId IN (:...vendorIds)', { vendorIds });
    }
    if (vendorIdFilter && !Number.isNaN(vendorIdFilter)) {
      pbQ.andWhere('p.vendorId = :vendorIdFilter', { vendorIdFilter });
    }
    if (offerCodeFilter) {
      pbQ.andWhere('p.offerCode = :offerCodeFilter', { offerCodeFilter });
    }

    const rows = await pbQ
      .select('p.status', 'status')
      .addSelect('p.vendorId', 'vendorId')
      .addSelect('COUNT(*)', 'cnt')
      .groupBy('p.status')
      .addGroupBy('p.vendorId')
      .getRawMany();

    let pending = 0;
    let received = 0;
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    let postbacksCreated = 0;
    const byVendorAcc = {};

    for (const r of rows) {
      const cnt = Number(r.cnt) || 0;
      const status = String(r.status || '');
      const vid = r.vendorId != null ? Number(r.vendorId) : null;
      postbacksCreated += cnt;
      if (status === ConversionPostbackStatus.PENDING) pending += cnt;
      else if (status === ConversionPostbackStatus.RECEIVED) received += cnt;
      else if (status === ConversionPostbackStatus.SENT) sent += cnt;
      else if (status === ConversionPostbackStatus.FAILED) failed += cnt;
      else if (status === ConversionPostbackStatus.SKIPPED) skipped += cnt;

      const key = vid || 0;
      if (!byVendorAcc[key]) {
        const v = vid ? vendorMap[vid] : null;
        byVendorAcc[key] = {
          vendorId: vid,
          vendorName: v?.name || (vid ? `Vendor #${vid}` : 'Unknown'),
          vendorCode: v?.code || null,
          pending: 0,
          received: 0,
          sent: 0,
          failed: 0,
          skipped: 0,
          total: 0,
        };
      }
      byVendorAcc[key].total += cnt;
      if (status === ConversionPostbackStatus.PENDING) byVendorAcc[key].pending += cnt;
      else if (status === ConversionPostbackStatus.RECEIVED) byVendorAcc[key].received += cnt;
      else if (status === ConversionPostbackStatus.SENT) byVendorAcc[key].sent += cnt;
      else if (status === ConversionPostbackStatus.FAILED) byVendorAcc[key].failed += cnt;
      else if (status === ConversionPostbackStatus.SKIPPED) byVendorAcc[key].skipped += cnt;
    }

    const opQ = getPostbackRepo()
      .createQueryBuilder('p')
      .where('p.createdAt >= :since', { since })
      .andWhere('p.operatorStatus IS NOT NULL')
      .andWhere("p.operatorStatus <> ''");
    if (to) opQ.andWhere('p.createdAt <= :until', { until: to });
    if (scopedCampaignIds.length && vendorIds.length) {
      opQ.andWhere(
        '(p.campaignId IN (:...scopedCampaignIds) OR p.vendorId IN (:...vendorIds))',
        { scopedCampaignIds, vendorIds },
      );
    } else if (scopedCampaignIds.length) {
      opQ.andWhere('p.campaignId IN (:...scopedCampaignIds)', { scopedCampaignIds });
    } else {
      opQ.andWhere('p.vendorId IN (:...vendorIds)', { vendorIds });
    }
    if (vendorIdFilter && !Number.isNaN(vendorIdFilter)) {
      opQ.andWhere('p.vendorId = :vendorIdFilter', { vendorIdFilter });
    }
    if (offerCodeFilter) {
      opQ.andWhere('p.offerCode = :offerCodeFilter', { offerCodeFilter });
    }
    const operatorRows = await opQ
      .select('LOWER(p.operatorStatus)', 'operatorStatus')
      .addSelect('COUNT(*)', 'cnt')
      .groupBy('LOWER(p.operatorStatus)')
      .getRawMany();
    const latestByOperatorStatus = operatorRows
      .map((r) => ({
        status: String(r.operatorStatus || 'unknown'),
        count: Number(r.cnt) || 0,
      }))
      .sort((a, b) => b.count - a.count);

    let callbacksReceived = 0;
    let byOperatorStatus = latestByOperatorStatus;
    if (scopedCampaignIds.length) {
      try {
        const statusExpr =
          `LOWER(COALESCE(NULLIF((regexp_match(l.request_body, '"status"[[:space:]]*:[[:space:]]*"([^"]+)"'))[1], ''), 'unknown'))`;
        const cbQ = getApiCallLogRepo()
          .createQueryBuilder('l')
          .where('l.callType = :cbType', { cbType: ApiCallType.BILLING_CALLBACK })
          .andWhere('l.campaignId IN (:...scopedCampaignIds)', { scopedCampaignIds })
          .andWhere('l.createdAt >= :since', { since });
        if (to) cbQ.andWhere('l.createdAt <= :until', { until: to });
        const cbRows = await cbQ
          .select(statusExpr, 'operatorStatus')
          .addSelect('COUNT(*)', 'cnt')
          .groupBy(statusExpr)
          .getRawMany();
        const hits = [];
        for (const row of cbRows) {
          const count = Number(row.cnt) || 0;
          callbacksReceived += count;
          hits.push({
            status: String(row.operatorStatus || 'unknown'),
            count,
          });
        }
        hits.sort((a, b) => b.count - a.count);
        if (hits.length) byOperatorStatus = hits;
      } catch (err) {
        console.warn(`callback status aggregation failed: ${err?.message || err}`);
        callbacksReceived = latestByOperatorStatus.reduce((n, r) => n + r.count, 0);
      }
    } else {
      callbacksReceived = latestByOperatorStatus.reduce((n, r) => n + r.count, 0);
    }

    return {
      msisdnResolved,
      heFailCg,
      postbacksCreated,
      pending,
      received,
      sent,
      failed,
      skipped,
      callbacksReceived,
      byOperatorStatus,
      byVendor: Object.values(byVendorAcc).sort((a, b) => b.total - a.total),
      since: since.toISOString(),
      until: to ? to.toISOString() : null,
    };
  };

  const listStatusOptions = async (userId) => {
    const { campaignIds, vendorIds } = await resolveUserScope(userId);
    if (!campaignIds.length && !vendorIds.length) {
      return { statuses: [], checksub: [] };
    }
    const scoped = () => {
      const qb = getPostbackRepo().createQueryBuilder('p');
      if (campaignIds.length && vendorIds.length) {
        qb.where(
          '(p.campaignId IN (:...campaignIds) OR p.vendorId IN (:...vendorIds))',
          { campaignIds, vendorIds },
        );
      } else if (campaignIds.length) {
        qb.where('p.campaignId IN (:...campaignIds)', { campaignIds });
      } else {
        qb.where('p.vendorId IN (:...vendorIds)', { vendorIds });
      }
      return qb;
    };

    const statusRows = await scoped()
      .select('p.status', 'value')
      .addSelect('COUNT(*)', 'count')
      .andWhere("p.status IS NOT NULL AND p.status <> ''")
      .groupBy('p.status')
      .orderBy('COUNT(*)', 'DESC')
      .getRawMany();

    const outcomeRows = await scoped()
      .select('p.delayedChecksubOutcome', 'value')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.delayedChecksubOutcome')
      .orderBy('COUNT(*)', 'DESC')
      .getRawMany();

    const jobRows = await scoped()
      .select('p.delayedChecksubStatus', 'value')
      .addSelect('COUNT(*)', 'count')
      .andWhere("p.delayedChecksubStatus IS NOT NULL AND p.delayedChecksubStatus <> ''")
      .groupBy('p.delayedChecksubStatus')
      .orderBy('COUNT(*)', 'DESC')
      .getRawMany();

    const jobLabels = {
      pending: 'Pending (not checked yet)',
      completed: 'Completed',
      failed: 'Check failed',
      skipped: 'Skipped',
    };
    const checksub = [];
    for (const row of outcomeRows) {
      const value = String(row.value || '').trim();
      const count = Number(row.count) || 0;
      if (!value) {
        if (count) {
          checksub.push({
            value: 'outcome:__none__',
            label: 'No 30m result',
            group: 'result',
            count,
          });
        }
        continue;
      }
      checksub.push({
        value: `outcome:${value}`,
        label: value,
        group: 'result',
        count,
      });
    }
    for (const row of jobRows) {
      const value = String(row.value || '').trim();
      if (!value) continue;
      const key = value.toLowerCase();
      checksub.push({
        value: `job:${key}`,
        label: jobLabels[key] || value,
        group: 'job',
        count: Number(row.count) || 0,
      });
    }

    return {
      statuses: statusRows
        .filter((row) => String(row.value || '').trim())
        .map((row) => ({
          value: String(row.value),
          label: String(row.value),
          count: Number(row.count) || 0,
        })),
      checksub,
    };
  };

  const listPostbacks = (userId, query = {}) =>
    listPostbacksImpl(queryCtx(), userId, query);

  const getPostbackById = (id, userId) =>
    getPostbackByIdImpl(queryCtx(), id, userId);

  const applyUserScope = (qb, alias, campaignIds, vendorIds) => {
    if (campaignIds.length && vendorIds.length) {
      qb.andWhere(
        `(${alias}.campaignId IN (:...campaignIds) OR ${alias}.vendorId IN (:...vendorIds))`,
        { campaignIds, vendorIds },
      );
    } else if (campaignIds.length) {
      qb.andWhere(`${alias}.campaignId IN (:...campaignIds)`, { campaignIds });
    } else {
      qb.andWhere(`${alias}.vendorId IN (:...vendorIds)`, { vendorIds });
    }
  };

  /**
   * All postback activity for a date range, grouped by MSISDN.
   * Includes rows created earlier if callback/fire happened today.
   */
  const getDayReport = (userId, query = {}) =>
    getDayReportImpl(queryCtx(), userId, query);

  /**
   * Streams postback CSV in keyset-batched chunks so large custom date ranges
   * start downloading immediately without blocking memory or timing out.
   */
  const streamDayReportCsv = (userId, query = {}, res) =>
    streamDayReportCsvImpl(queryCtx(), userId, query, res);

  return {
    getSummary,
    listStatusOptions,
    listPostbacks,
    getPostbackById,
    getDayReport,
    streamDayReportCsv,
  };
}
