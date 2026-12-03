import { getRepository } from '../../database/index.js';
import { DailyStat } from '../../database/entities/daily-stat.entity.js';
import { Visit } from '../../database/entities/visit.entity.js';
import { VisitEvent, VisitEventType } from '../../database/entities/visit-event.entity.js';
import { ConversionPostback, ConversionPostbackStatus } from '../../database/entities/conversion-postback.entity.js';
import { ApiCallLog, ApiCallType } from '../../database/entities/api-call-log.entity.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { Vendor } from '../../database/entities/vendor.entity.js';
import {
  DEFAULT_TIMEZONE,
  normalizeTimezone,
  resolveRangeBounds,
} from '../../common/zoned-day.js';
import { todayYmd } from '../partners/helpers/postback-day-report.js';
import { flowEngineService } from '../flow/flow-engine.service.js';
import { resolveFlowOrBoth } from '../flow/flows/index.js';
import {
  countFlowConversions,
  resolveConversionRule,
} from '../flow/flows/conversion-rule.js';
import {
  bumpMetric,
  bumpOperatorStatus,
  eachYmd,
  emptyMetrics,
  flattenOperatorStatus,
  groupStatsRows,
  parseOperatorStatusMap,
  totalsFromRows,
} from './helpers/daily-stats.js';
import { filterCampaignsByMarket } from '../partners/helpers/campaign-market.js';

const MAX_ROLLUP_DAYS = 93;

const EVENT_METRIC = {
  [VisitEventType.OTP_SEND]: 'otpSend',
  [VisitEventType.OTP_VERIFY]: 'otpVerify',
  [VisitEventType.SUBSCRIBE_SUCCESS]: 'subscribeSuccess',
  [VisitEventType.SUBSCRIBE_FAILED]: 'subscribeFailed',
};

function n(value) {
  return Number(value) || 0;
}

export const createDailyStatsService = () => {
  const getStatRepo = () => getRepository(DailyStat);
  const getVisitRepo = () => getRepository(Visit);
  const getVisitEventRepo = () => getRepository(VisitEvent);
  const getPostbackRepo = () => getRepository(ConversionPostback);
  const getApiCallLogRepo = () => getRepository(ApiCallLog);
  const getCampaignRepo = () => getRepository(Campaign);
  const getVendorRepo = () => getRepository(Vendor);

  const resolveUserScope = async (userId) => {
    const [campaigns, vendors] = await Promise.all([
      getCampaignRepo().find({
        where: { userId },
        relations: { marketOperator: { country: true } },
      }),
      getVendorRepo().find({
        where: { userId },
        select: ['id', 'name', 'code'],
      }),
    ]);
    return {
      campaigns,
      vendors,
      campaignIds: campaigns.map((c) => c.id),
      vendorIds: vendors.map((v) => v.id),
    };
  };

  const collectDay = async (ymd, timezone = DEFAULT_TIMEZONE, { persist = true } = {}) => {
    const date = String(ymd || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { date, rows: 0 };
    }
    const tz = normalizeTimezone(timezone);
    const { from, to } = resolveRangeBounds({ from: date, to: date, timezone: tz });
    const map = new Map();

    const eventTypes = Object.keys(EVENT_METRIC);
    const [
      visitRows,
      eventRows,
      queuedRows,
      sentRows,
      skipRows,
      heRows,
      unmatchedRows,
      billingLogRows,
    ] = await Promise.all([
      getVisitRepo()
        .createQueryBuilder('v')
        .select('v.campaignId', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect('COUNT(*)', 'visits')
        .addSelect(
          `SUM(CASE WHEN v.phone IS NOT NULL AND v.phone <> '' THEN 1 ELSE 0 END)`,
          'msisdnResolved',
        )
        .where('v.createdAt BETWEEN :from AND :to', { from, to })
        .groupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .getRawMany(),
      getVisitEventRepo()
        .createQueryBuilder('e')
        .innerJoin('e.visit', 'v')
        .select('v.campaignId', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect('e.eventType', 'eventType')
        .addSelect('COUNT(*)', 'cnt')
        .where('e.createdAt BETWEEN :from AND :to', { from, to })
        .andWhere('e.eventType IN (:...eventTypes)', { eventTypes })
        .groupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .addGroupBy('e.eventType')
        .getRawMany(),
      getPostbackRepo()
        .createQueryBuilder('p')
        .select('p.campaignId', 'campaignId')
        .addSelect('p.vendorId', 'vendorId')
        .addSelect('p.status', 'status')
        .addSelect('COUNT(*)', 'cnt')
        .where('p.createdAt BETWEEN :from AND :to', { from, to })
        .groupBy('p.campaignId')
        .addGroupBy('p.vendorId')
        .addGroupBy('p.status')
        .getRawMany(),
      getPostbackRepo()
        .createQueryBuilder('p')
        .select('p.campaignId', 'campaignId')
        .addSelect('p.vendorId', 'vendorId')
        .addSelect('p.status', 'status')
        .addSelect('COUNT(*)', 'cnt')
        .where('p.sentAt BETWEEN :from AND :to', { from, to })
        .groupBy('p.campaignId')
        .addGroupBy('p.vendorId')
        .addGroupBy('p.status')
        .getRawMany(),
      getPostbackRepo()
        .createQueryBuilder('p')
        .select('p.campaignId', 'campaignId')
        .addSelect('p.vendorId', 'vendorId')
        .addSelect('COUNT(*)', 'cnt')
        .where('p.status = :skipped', { skipped: ConversionPostbackStatus.SKIPPED })
        .andWhere('p.sentAt IS NULL')
        .andWhere('p.updatedAt BETWEEN :from AND :to', { from, to })
        .groupBy('p.campaignId')
        .addGroupBy('p.vendorId')
        .getRawMany(),
      getApiCallLogRepo()
        .createQueryBuilder('l')
        .leftJoin(Visit, 'v', 'v.id = l.visitId')
        .select('COALESCE(l.campaignId, v.campaignId)', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect('COUNT(*)', 'cnt')
        .where('l.createdAt BETWEEN :from AND :to', { from, to })
        .andWhere('l.callType = :heRedirect', { heRedirect: ApiCallType.HE_REDIRECT })
        .andWhere('l.success = :fail', { fail: false })
        .groupBy('l.campaignId')
        .addGroupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .getRawMany(),
      getApiCallLogRepo()
        .createQueryBuilder('l')
        .leftJoin(Visit, 'v', 'v.id = l.visitId')
        .select('COALESCE(l.campaignId, v.campaignId)', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect('COUNT(*)', 'cnt')
        .where('l.createdAt BETWEEN :from AND :to', { from, to })
        .andWhere('l.callType = :billing', { billing: ApiCallType.BILLING_CALLBACK })
        .andWhere('(l.success = :fail OR l.visitId IS NULL)', { fail: false })
        .groupBy('l.campaignId')
        .addGroupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .getRawMany(),
      getApiCallLogRepo()
        .createQueryBuilder('l')
        .leftJoin(Visit, 'v', 'v.id = l.visitId')
        .select('COALESCE(l.campaignId, v.campaignId)', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect('COUNT(*)', 'cnt')
        .where('l.createdAt BETWEEN :from AND :to', { from, to })
        .andWhere('l.callType = :billing', { billing: ApiCallType.BILLING_CALLBACK })
        .andWhere('l.success = :ok', { ok: true })
        .andWhere('l.visitId IS NOT NULL')
        .groupBy('l.campaignId')
        .addGroupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .getRawMany(),
    ]);

    for (const row of visitRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'visits', n(row.visits));
      bumpMetric(map, row.campaignId, row.vendorId, 'msisdnResolved', n(row.msisdnResolved));
    }

    for (const row of eventRows) {
      const field = EVENT_METRIC[row.eventType];
      if (field) bumpMetric(map, row.campaignId, row.vendorId, field, n(row.cnt));
    }

    for (const row of queuedRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'postbacksQueued', n(row.cnt));
      const status = String(row.status || '');
      if (status === ConversionPostbackStatus.PENDING) {
        bumpMetric(map, row.campaignId, row.vendorId, 'pending', n(row.cnt));
      }
    }

    for (const row of sentRows) {
      const status = String(row.status || '');
      if (status === ConversionPostbackStatus.SENT) {
        bumpMetric(map, row.campaignId, row.vendorId, 'vendorSent', n(row.cnt));
      } else if (status === ConversionPostbackStatus.FAILED) {
        bumpMetric(map, row.campaignId, row.vendorId, 'vendorFailed', n(row.cnt));
      } else if (status === ConversionPostbackStatus.SKIPPED) {
        bumpMetric(map, row.campaignId, row.vendorId, 'skipped', n(row.cnt));
      }
    }

    for (const row of skipRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'skipped', n(row.cnt));
    }

    for (const row of heRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'heFailCg', n(row.cnt));
    }

    for (const row of unmatchedRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'unmatchedCallbacks', n(row.cnt));
    }

    for (const row of billingLogRows) {
      bumpMetric(map, row.campaignId, row.vendorId, 'billingReceived', n(row.cnt));
    }

    try {
      const statusExpr =
        `LOWER(COALESCE(NULLIF((regexp_match(l.request_body, '"status"[[:space:]]*:[[:space:]]*"([^"]+)"'))[1], ''), 'unknown'))`;
      const statusRows = await getApiCallLogRepo()
        .createQueryBuilder('l')
        .leftJoin(Visit, 'v', 'v.id = l.visitId')
        .select('COALESCE(l.campaignId, v.campaignId)', 'campaignId')
        .addSelect('v.vendorId', 'vendorId')
        .addSelect(statusExpr, 'operatorStatus')
        .addSelect('COUNT(*)', 'cnt')
        .where('l.createdAt BETWEEN :from AND :to', { from, to })
        .andWhere('l.callType = :billing', { billing: ApiCallType.BILLING_CALLBACK })
        .groupBy('l.campaignId')
        .addGroupBy('v.campaignId')
        .addGroupBy('v.vendorId')
        .addGroupBy(statusExpr)
        .getRawMany();
      for (const row of statusRows) {
        bumpOperatorStatus(
          map,
          row.campaignId,
          row.vendorId,
          row.operatorStatus || 'unknown',
          n(row.cnt),
        );
      }
    } catch (err) {
      console.warn(`daily_stats operator status rollup (logs): ${err?.message || err}`);
      const fallbackRows = await getPostbackRepo()
        .createQueryBuilder('p')
        .select('p.campaignId', 'campaignId')
        .addSelect('p.vendorId', 'vendorId')
        .addSelect('LOWER(p.operatorStatus)', 'operatorStatus')
        .addSelect('COUNT(*)', 'cnt')
        .where('p.updatedAt BETWEEN :from AND :to', { from, to })
        .andWhere('p.operatorStatus IS NOT NULL')
        .andWhere("p.operatorStatus <> ''")
        .groupBy('p.campaignId')
        .addGroupBy('p.vendorId')
        .addGroupBy('LOWER(p.operatorStatus)')
        .getRawMany();
      for (const row of fallbackRows) {
        bumpOperatorStatus(
          map,
          row.campaignId,
          row.vendorId,
          row.operatorStatus || 'unknown',
          n(row.cnt),
        );
      }
    }

    if (!persist) return { date, timezone: tz, map };
    return persistDay(date, tz, map);
  };

  const rollupDay = (ymd, timezone = DEFAULT_TIMEZONE) =>
    collectDay(ymd, timezone, { persist: true });

  const aggregateDayFromRaw = (ymd, timezone = DEFAULT_TIMEZONE) =>
    collectDay(ymd, timezone, { persist: false });

  const persistDay = async (date, tz, map) => {
    const rolledAt = new Date();
    const entities = [...map.values()].map((row) => {
      const { operatorStatus, ...rest } = row;
      return getStatRepo().create({
        ...emptyMetrics(),
        ...rest,
        operatorStatusJson: parseOperatorStatusMap(operatorStatus),
        statDate: date,
        timezone: tz,
        campaignId: n(row.campaignId),
        vendorId: n(row.vendorId),
        rolledAt,
      });
    });

    await getStatRepo()
      .createQueryBuilder()
      .delete()
      .where('statDate = :date', { date })
      .andWhere('timezone = :tz', { tz })
      .execute();

    if (entities.length) {
      await getStatRepo().save(entities);
    }

    return { date, timezone: tz, rows: entities.length };
  };

  const dayNeedsOperatorBackfill = async (ymd, timezone) => {
    const row = await getStatRepo()
      .createQueryBuilder('s')
      .select('COUNT(*)', 'cnt')
      .where('s.statDate = :date', { date: ymd })
      .andWhere('s.timezone = :tz', { tz: timezone })
      .andWhere('s.operatorStatusJson IS NULL')
      .getRawOne();
    return n(row?.cnt) > 0;
  };

  const lastRolledAt = async (ymd, timezone) => {
    const row = await getStatRepo()
      .createQueryBuilder('s')
      .select('MAX(s.rolledAt)', 'rolledAt')
      .addSelect('COUNT(*)', 'cnt')
      .where('s.statDate = :date', { date: ymd })
      .andWhere('s.timezone = :tz', { tz: timezone })
      .getRawOne();
    return {
      rolledAt: row?.rolledAt ? new Date(row.rolledAt) : null,
      count: n(row?.cnt),
    };
  };

  const ensureDay = async (ymd, timezone = DEFAULT_TIMEZONE, { force = false } = {}) => {
    const tz = normalizeTimezone(timezone);
    const today = todayYmd(tz);
    if (ymd === today && !force) {
      return { date: ymd, skipped: true, rows: 0, reason: 'today_is_raw' };
    }
    const { count } = await lastRolledAt(ymd, tz);
    const needsOperator = count > 0 ? await dayNeedsOperatorBackfill(ymd, tz) : false;
    if (!force && !needsOperator && count > 0) {
      return { date: ymd, skipped: true, rows: count };
    }
    return rollupDay(ymd, tz);
  };

  const rollupRange = async (fromYmd, toYmd, timezone = DEFAULT_TIMEZONE, opts = {}) => {
    const tz = normalizeTimezone(timezone);
    const today = todayYmd(tz);
    const days = eachYmd(fromYmd, toYmd)
      .slice(0, MAX_ROLLUP_DAYS)
      .filter((day) => opts.force || day < today);
    const rolled = [];
    for (const day of days) {
      rolled.push(await ensureDay(day, timezone, opts));
    }
    return rolled;
  };

  const rollupRecent = async (timezone = DEFAULT_TIMEZONE) => {
    const tz = normalizeTimezone(timezone);
    const today = todayYmd(tz);
    const yesterdayDate = new Date(`${today}T00:00:00Z`);
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);
    return [await rollupDay(yesterday, tz)];
  };

  const loadReportData = async (userId, query = {}) => {
    const timezone = normalizeTimezone(query.timezone || DEFAULT_TIMEZONE);
    const today = todayYmd(timezone);
    let from = String(query.from || query.date || today).slice(0, 10);
    let to = String(query.to || from).slice(0, 10);
    if (from > to) {
      const swap = from;
      from = to;
      to = swap;
    }
    const days = eachYmd(from, to);
    const rangeClamped = days.length > MAX_ROLLUP_DAYS;
    const usedDays = days.slice(0, MAX_ROLLUP_DAYS);
    to = usedDays[usedDays.length - 1] || from;

    const includesToday = from <= today && to >= today;
    const yesterdayDate = new Date(`${today}T00:00:00Z`);
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);
    const statsFrom = from;
    const statsTo = includesToday ? (from < today ? yesterday : null) : to;
    if (statsTo && statsFrom <= statsTo) {
      await rollupRange(statsFrom, statsTo, timezone);
    }

    const { campaignIds, vendorIds, campaigns, vendors } = await resolveUserScope(userId);
    const emptyBase = {
      from,
      to,
      timezone,
      rangeClamped,
      source: includesToday ? 'raw_today' : 'daily_stats',
      todayLive: includesToday,
      named: [],
      campaigns,
      vendors,
      campaignIds,
      vendorIds,
    };
    if (!campaignIds.length && !vendorIds.length) {
      return emptyBase;
    }

    const campaignId = parseInt(query.campaignId, 10);
    const vendorId = parseInt(query.vendorId, 10);
    const countryFilter = String(query.country || '').trim();
    const operatorFilter = String(query.operator || '').trim();
    const hasCampaignPick = Number.isFinite(campaignId) && campaignId > 0;
    const hasMarketFilter = Boolean(countryFilter || operatorFilter || hasCampaignPick);
    const allowedCampaignIds = hasMarketFilter
      ? filterCampaignsByMarket(campaigns, query).map((campaign) => campaign.id)
      : null;
    if (allowedCampaignIds && allowedCampaignIds.length === 0) {
      return emptyBase;
    }
    if (Number.isFinite(vendorId) && vendorId > 0 && !vendorIds.includes(vendorId)) {
      return emptyBase;
    }

    const campaignMap = Object.fromEntries(campaigns.map((c) => [c.id, c]));
    const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));
    const nameRow = (row, date = row.statDate) => {
      const cid = n(row.campaignId);
      const vid = n(row.vendorId);
      return {
        ...emptyMetrics(),
        ...row,
        statDate: date,
        timezone,
        campaignId: cid,
        vendorId: vid,
        operatorStatus: parseOperatorStatusMap(row.operatorStatus || row.operatorStatusJson),
        campaignName:
          campaignMap[cid]?.name || (cid ? `Campaign #${cid}` : 'Unattributed'),
        vendorName: vendorMap[vid]?.name || (vid ? `Vendor #${vid}` : 'Unattributed'),
        vendorCode: vendorMap[vid]?.code || null,
      };
    };
    const hasVendorPick = Number.isFinite(vendorId) && vendorId > 0;
    const inScope = (row) => {
      const cid = n(row.campaignId);
      const vid = n(row.vendorId);
      if (allowedCampaignIds && !allowedCampaignIds.includes(cid)) return false;
      if (hasVendorPick && vid !== vendorId) return false;
      if (!allowedCampaignIds && !hasVendorPick) {
        const okCampaign = campaignIds.length > 0 && campaignIds.includes(cid);
        const okVendor = vendorIds.length > 0 && vendorIds.includes(vid);
        const okUnattributed = cid === 0 && vid === 0;
        if (!okCampaign && !okVendor && !okUnattributed) return false;
      }
      return true;
    };

    const named = [];
    if (statsTo && statsFrom <= statsTo) {
      const qb = getStatRepo()
        .createQueryBuilder('s')
        .where('s.statDate BETWEEN :from AND :to', { from: statsFrom, to: statsTo })
        .andWhere('s.timezone = :timezone', { timezone });
      if (allowedCampaignIds) {
        qb.andWhere('s.campaignId IN (:...allowedCampaignIds)', { allowedCampaignIds });
      }
      if (hasVendorPick) {
        qb.andWhere('s.vendorId = :vendorId', { vendorId });
      }
      if (!allowedCampaignIds && !hasVendorPick) {
        if (campaignIds.length && vendorIds.length) {
          qb.andWhere(
            '(s.campaignId IN (:...campaignIds) OR s.vendorId IN (:...vendorIds) OR (s.campaignId = 0 AND s.vendorId = 0))',
            { campaignIds, vendorIds },
          );
        } else if (campaignIds.length) {
          qb.andWhere('(s.campaignId IN (:...campaignIds) OR (s.campaignId = 0 AND s.vendorId = 0))', {
            campaignIds,
          });
        } else if (vendorIds.length) {
          qb.andWhere('(s.vendorId IN (:...vendorIds) OR (s.campaignId = 0 AND s.vendorId = 0))', {
            vendorIds,
          });
        }
      }
      const stored = await qb.orderBy('s.statDate', 'DESC').getMany();
      named.push(...stored.map((row) => nameRow(row)));
    }

    if (includesToday) {
      const live = await aggregateDayFromRaw(today, timezone);
      for (const row of live.map.values()) {
        if (!inScope(row)) continue;
        named.push(nameRow(row, today));
      }
    }

    const source = includesToday
      ? statsTo && statsFrom <= statsTo
        ? 'daily_stats+raw_today'
        : 'raw_today'
      : 'daily_stats';
    return {
      from,
      to,
      timezone,
      rangeClamped,
      source,
      todayLive: includesToday,
      named,
      campaigns,
      vendors,
      campaignIds,
      vendorIds,
    };
  };

  const getReport = async (userId, query = {}) => {
    const groupBy = String(query.groupBy || 'date');
    const data = await loadReportData(userId, query);
    return {
      from: data.from,
      to: data.to,
      timezone: data.timezone,
      groupBy: STAT_GROUP_BY_SAFE(groupBy),
      rangeClamped: data.rangeClamped,
      source: data.source,
      todayLive: data.todayLive,
      totals: totalsFromRows(data.named),
      rows: groupStatsRows(data.named, groupBy),
    };
  };

  const getDashboardSummary = async (userId, query = {}) => {
    const timezone = normalizeTimezone(query.timezone || DEFAULT_TIMEZONE);
    let from = String(query.from || '').slice(0, 10);
    let to = String(query.to || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const span = Math.min(Math.max(Number(query.days) || 30, 1), MAX_ROLLUP_DAYS);
      to = todayYmd(timezone);
      const dt = new Date(`${to}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() - (span - 1));
      from = dt.toISOString().slice(0, 10);
    }
    const reportData = await loadReportData(userId, {
      ...query,
      from,
      to,
      timezone,
    });
    const dateRows = groupStatsRows(reportData.named, 'date');
    const vendorRows = groupStatsRows(reportData.named, 'vendor');
    const campaignRows = groupStatsRows(reportData.named, 'campaign');
    const totals = totalsFromRows(reportData.named);
    const scopedCampaigns = reportData.campaigns || [];
    const ruleByCampaign = Object.fromEntries(
      scopedCampaigns.map((campaign) => {
        const flow = resolveFlowOrBoth(
          flowEngineService.normalizeMode(campaign.verificationMode),
        );
        const parsed = flowEngineService.parseFlowConfig(campaign.flowConfig);
        return [
          campaign.id,
          resolveConversionRule(flow, {
            apiExpose: flowEngineService.isApiExposeFlow(parsed),
          }),
        ];
      }),
    );
    let conversions = 0;
    for (const row of campaignRows) {
      const cid = n(row.campaignId);
      conversions += countFlowConversions(
        row,
        ruleByCampaign[cid] || 'subscribe_or_callback',
      );
    }
    const byOperatorStatus = flattenOperatorStatus(dateRows);
    const callbacksReceived =
      byOperatorStatus.reduce((sum, row) => sum + (Number(row.count) || 0), 0) ||
      n(totals.billingReceived) + n(totals.unmatchedCallbacks);
    const byDateMap = Object.fromEntries(
      dateRows.map((row) => [row.statDate, row]),
    );
    const byDate = eachYmd(reportData.from, reportData.to).map((statDate) => {
      const row = byDateMap[statDate];
      return {
        statDate,
        visits: n(row?.visits),
        msisdnResolved: n(row?.msisdnResolved),
        otpSend: n(row?.otpSend),
        otpVerify: n(row?.otpVerify),
        subscribeSuccess: n(row?.subscribeSuccess),
        subscribeFailed: n(row?.subscribeFailed),
        postbacksQueued: n(row?.postbacksQueued),
        pending: n(row?.pending),
        billingReceived: n(row?.billingReceived),
        vendorSent: n(row?.vendorSent),
        vendorFailed: n(row?.vendorFailed),
        skipped: n(row?.skipped),
        unmatchedCallbacks: n(row?.unmatchedCallbacks),
        heFailCg: n(row?.heFailCg),
      };
    });

    // Vendor Checksub / Quality breakdown. Same timezone window and
    // country / operator / campaign scope as the postback list.
    let vendorQuality = [];
    try {
      const { from: fromDate, to: toDate } = resolveRangeBounds({ from, to, timezone });
      const outcomeNorm = `UPPER(REPLACE(REPLACE(COALESCE(p.delayedChecksubOutcome, ''), '-', '_'), ' ', '_'))`;
      const notPendingJob = `COALESCE(p.delayedChecksubStatus, '') <> 'pending'`;
      const activeSql = `${outcomeNorm} IN ('ACTIVE', 'ACTIVE_SUBSCRIBER', 'ACTIVESUBSCRIBER') AND ${notPendingJob}`;
      const parkingSql = `${outcomeNorm} IN ('PARKING', 'PARKING_PERIOD', 'ZERO_BAL', 'ZERO_BALANCE', 'INSUFFICIENT', 'INSUFFICIENT_BALANCE') AND ${notPendingJob}`;
      const qb = getPostbackRepo()
        .createQueryBuilder('p')
        .leftJoin(Vendor, 'v', 'v.id = p.vendorId')
        .select('p.vendorId', 'vendorId')
        .addSelect("COALESCE(v.name, 'Direct')", 'vendorName')
        .addSelect('v.code', 'vendorCode')
        .addSelect('COUNT(*)', 'totalAttempts')
        .addSelect(`COUNT(CASE WHEN ${activeSql} THEN 1 END)`, 'checksubActive')
        .addSelect(`COUNT(CASE WHEN ${parkingSql} THEN 1 END)`, 'checksubParking')
        .addSelect(
          "COUNT(CASE WHEN p.delayedChecksubStatus = 'pending' THEN 1 END)",
          'checksubPending',
        )
        .where('p.createdAt BETWEEN :from AND :to', { from: fromDate, to: toDate });

      const { campaignIds, vendorIds } = reportData;
      if (campaignIds.length && vendorIds.length) {
        qb.andWhere('(p.campaignId IN (:...campaignIds) OR p.vendorId IN (:...vendorIds))', {
          campaignIds,
          vendorIds,
        });
      } else if (campaignIds.length) {
        qb.andWhere('p.campaignId IN (:...campaignIds)', { campaignIds });
      } else if (vendorIds.length) {
        qb.andWhere('p.vendorId IN (:...vendorIds)', { vendorIds });
      }

      const qualityCampaignId = parseInt(query.campaignId, 10);
      const qualityVendorId = parseInt(query.vendorId, 10);
      const wantsCampaignScope = Boolean(
        String(query.country || '').trim() ||
          String(query.operator || '').trim() ||
          (Number.isFinite(qualityCampaignId) && qualityCampaignId > 0),
      );
      let qualityScopeEmpty = !fromDate || !toDate;
      if (wantsCampaignScope) {
        const qualityCampaignIds = filterCampaignsByMarket(scopedCampaigns, query).map(
          (campaign) => campaign.id,
        );
        if (!qualityCampaignIds.length) qualityScopeEmpty = true;
        else qb.andWhere('p.campaignId IN (:...qualityCampaignIds)', { qualityCampaignIds });
      }
      if (Number.isFinite(qualityVendorId) && qualityVendorId > 0) {
        qb.andWhere('p.vendorId = :qualityVendorId', { qualityVendorId });
      }

      const rawQuality = qualityScopeEmpty ? [] : await qb
        .groupBy('p.vendorId')
        .addGroupBy('v.name')
        .addGroupBy('v.code')
        .getRawMany();

      const visitsByVendor = Object.fromEntries(
        vendorRows.map((r) => [r.vendorId, n(r.visits)]),
      );

      vendorQuality = rawQuality
        .map((r) => {
          const attempts = n(r.totalAttempts);
          const active = n(r.checksubActive);
          const parking = n(r.checksubParking);
          const pending = n(r.checksubPending);
          const other = Math.max(0, attempts - active - parking - pending);
          const qualityPct = attempts > 0 ? Number(((active / attempts) * 100).toFixed(1)) : 0;
          return {
            vendorId: r.vendorId ? parseInt(r.vendorId, 10) : null,
            vendorName: r.vendorName || (r.vendorId ? `Vendor #${r.vendorId}` : 'Direct'),
            vendorCode: r.vendorCode || null,
            visits: visitsByVendor[r.vendorId] || 0,
            totalAttempts: attempts,
            checksubActive: active,
            checksubParking: parking,
            checksubPending: pending,
            checksubOther: other,
            qualityPct,
          };
        })
        .sort((a, b) => b.totalAttempts - a.totalAttempts);
    } catch (qErr) {
      console.warn('Failed to compute vendorQuality in getDashboardSummary:', qErr.message);
    }

    return {
      visits: n(totals.visits),
      conversions,
      msisdnResolved: n(totals.msisdnResolved),
      heFailCg: n(totals.heFailCg),
      otpSend: n(totals.otpSend),
      otpVerify: n(totals.otpVerify),
      subscribeSuccess: n(totals.subscribeSuccess),
      subscribeFailed: n(totals.subscribeFailed),
      postbacksCreated: n(totals.postbacksQueued),
      pending: n(totals.pending),
      received: n(totals.billingReceived),
      sent: n(totals.vendorSent),
      failed: n(totals.vendorFailed),
      skipped: n(totals.skipped),
      unmatchedCallbacks: n(totals.unmatchedCallbacks),
      callbacksReceived,
      byOperatorStatus,
      byDate,
      byVendor: vendorRows
        .map((row) => ({
          vendorId: row.vendorId || null,
          vendorName: row.vendorName,
          vendorCode: row.vendorCode,
          visits: n(row.visits),
          pending: n(row.pending),
          received: n(row.billingReceived),
          sent: n(row.vendorSent),
          failed: n(row.vendorFailed),
          skipped: n(row.skipped),
          total: n(row.postbacksQueued),
        }))
        .sort((a, b) => b.total - a.total || b.visits - a.visits),
      vendorQuality,
      since: reportData.from,
      until: reportData.to,
      timezone: reportData.timezone,
      source: reportData.source,
      todayLive: Boolean(reportData.todayLive),
    };
  };

  return {
    rollupDay,
    rollupRange,
    rollupRecent,
    ensureDay,
    aggregateDayFromRaw,
    getReport,
    getDashboardSummary,
  };
};

function STAT_GROUP_BY_SAFE(groupBy) {
  const allowed = ['date', 'campaign', 'vendor', 'campaign_vendor'];
  return allowed.includes(groupBy) ? groupBy : 'date';
}

export const dailyStatsService = createDailyStatsService();
