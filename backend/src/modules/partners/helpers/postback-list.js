import { In } from 'typeorm';
import { ConversionPostbackStatus } from '../../../database/entities/conversion-postback.entity.js';
import { VisitEventType } from '../../../database/entities/visit-event.entity.js';
import { ApiCallType } from '../../../database/entities/api-call-log.entity.js';
import { describeVendorFireDecision } from './operator-callback-status.js';
import { filterCampaignsByMarket, parseMultiParam } from './campaign-market.js';

function applyChecksubStatusFilter(qb, tokens) {
  const outcomes = [];
  const jobs = [];
  let includeEmptyOutcome = false;
  for (const token of tokens) {
    const raw = String(token || '').trim();
    if (!raw) continue;
    if (raw === 'outcome:__none__' || raw.toLowerCase() === 'none') {
      includeEmptyOutcome = true;
      continue;
    }
    if (raw.toLowerCase().startsWith('job:')) {
      const job = raw.slice(4).trim().toLowerCase();
      if (job) jobs.push(job);
      continue;
    }
    const outcome = raw.toLowerCase().startsWith('outcome:') ? raw.slice(8).trim() : raw;
    if (outcome) outcomes.push(outcome.toLowerCase());
  }
  const parts = [];
  const params = {};
  if (outcomes.length) {
    parts.push('LOWER(p.delayedChecksubOutcome) IN (:...checksubOutcomes)');
    params.checksubOutcomes = [...new Set(outcomes)];
  }
  if (jobs.length) {
    parts.push('LOWER(p.delayedChecksubStatus) IN (:...checksubJobs)');
    params.checksubJobs = [...new Set(jobs)];
  }
  if (includeEmptyOutcome) {
    parts.push("(p.delayedChecksubOutcome IS NULL OR p.delayedChecksubOutcome = '')");
  }
  if (!parts.length) return;
  qb.andWhere(`(${parts.join(' OR ')})`, params);
}

export const listPostbacks = async (ctx, userId, query = {}) => {
const {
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
} = ctx;
  const { campaignIds, vendorIds, campaigns, vendors } = await resolveUserScope(userId);
  if (!campaignIds.length && !vendorIds.length) {
    return { total: 0, page: 1, limit: 25, items: [] };
  }

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 25));
  const statuses = parseMultiParam(query.status).map((value) => value.toLowerCase());
  const checksubTokens = parseMultiParam(query.checksubStatus);
  const operatorStatus = String(query.operatorStatus || '').trim().toLowerCase();
  const q = String(query.q || '').trim();
  const vendorIdFilter = query.vendorId
    ? parseInt(query.vendorId, 10)
    : null;
  const campaignIdFilter = parseInt(query.campaignId, 10);
  const offerCodeFilter = String(query.offerCode || '').trim();
  const campidFilter = String(query.campid || '').trim();
  const wantsCampaignScope = Boolean(
    String(query.country || '').trim() ||
      String(query.operator || '').trim() ||
      (Number.isFinite(campaignIdFilter) && campaignIdFilter > 0),
  );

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

  if (wantsCampaignScope) {
    const matchedCampaignIds = filterCampaignsByMarket(campaigns, query).map((c) => c.id);
    if (!matchedCampaignIds.length) {
      return { total: 0, page, limit, items: [] };
    }
    qb.andWhere('p.campaignId IN (:...matchedCampaignIds)', { matchedCampaignIds });
  }
  if (statuses.length === 1) {
    qb.andWhere('LOWER(p.status) = :status', { status: statuses[0] });
  } else if (statuses.length > 1) {
    qb.andWhere('LOWER(p.status) IN (:...statuses)', { statuses });
  }
  if (checksubTokens.length) {
    applyChecksubStatusFilter(qb, checksubTokens);
  }
  if (operatorStatus) {
    qb.andWhere('LOWER(p.operatorStatus) = :operatorStatus', { operatorStatus });
  }
  if (vendorIdFilter && !Number.isNaN(vendorIdFilter)) {
    qb.andWhere('p.vendorId = :vendorIdFilter', { vendorIdFilter });
  }
  if (offerCodeFilter) {
    qb.andWhere('p.offerCode = :offerCodeFilter', { offerCodeFilter });
  }
  if (campidFilter) {
    const campidLike = `%${campidFilter.replace(/[\\%_]/g, '\\$&')}%`;
    qb.andWhere(
      "(LOWER(p.campid) LIKE :campidLike OR LOWER(p.trackingCampid) LIKE :campidLike)",
      { campidLike: campidLike.toLowerCase() },
    );
  }
  if (q) {
    const like = `%${q}%`;
    qb.andWhere(
      '(p.msisdn LIKE :like OR p.clickId LIKE :like OR p.rcid LIKE :like OR p.campid LIKE :like OR p.trackingCampid LIKE :like OR p.offerCode LIKE :like)',
      { like },
    );
  }
  applyCreatedAtRange(qb, 'p', query);

  const total = await qb.clone().getCount();
  const rows = await qb
    .orderBy('p.createdAt', 'DESC')
    .addOrderBy('p.id', 'DESC')
    .skip((page - 1) * limit)
    .take(limit)
    .getMany();

  const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));
  // Load any referenced vendors not in user's vendor list (edge)
  const missingVids = [
    ...new Set(
      rows
        .map((r) => r.vendorId)
        .filter((id) => id && !vendorMap[id]),
    ),
  ];
  if (missingVids.length) {
    const extra = await getVendorRepo().find({
      where: { id: In(missingVids), userId },
    });
    for (const v of extra) vendorMap[v.id] = v;
  }

  const campaignMap = Object.fromEntries(campaigns.map((c) => [c.id, c]));
  const missingCids = [
    ...new Set(
      rows
        .map((r) => r.campaignId)
        .filter((id) => id && !campaignMap[id]),
    ),
  ];
  if (missingCids.length) {
    const extra = await getCampaignRepo().find({
      where: { id: In(missingCids), userId },
      select: ['id', 'name', 'country', 'operator'],
    });
    for (const c of extra) campaignMap[c.id] = c;
  }

  return {
    total,
    page,
    limit,
    items: rows.map((r) => serializePostback(r, vendorMap, campaignMap)),
  };
};

export const getPostbackById = async (ctx, id, userId) => {
const {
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
} = ctx;
  const row = await getPostbackRepo().findOne({
    where: { id: parseInt(id, 10) },
  });
  if (!row) {
    const err = new Error('Postback not found');
    err.statusCode = 404;
    throw err;
  }
  await assertPostbackAccess(row, userId);

  let vendor = null;
  if (row.vendorId) {
    vendor = await getVendorRepo().findOne({ where: { id: row.vendorId } });
  }
  const vendorMap = vendor ? { [vendor.id]: vendor } : {};

  let campaign = null;
  if (row.campaignId) {
    campaign = await getCampaignRepo().findOne({
      where: { id: parseInt(row.campaignId, 10) },
      select: ['id', 'name', 'country', 'operator'],
    });
  }
  const campaignMap = campaign ? { [campaign.id]: campaign } : {};

  let billingReceived = false;
  let billingReceivedAt = null;
  if (row.visitId) {
    const ev = await getVisitEventRepo().findOne({
      where: {
        visitId: row.visitId,
        eventType: VisitEventType.CALLBACK_RECEIVED,
      },
      order: { id: 'DESC' },
    });
    if (ev) {
      billingReceived = true;
      billingReceivedAt = ev.createdAt || null;
    }
    const billLog = await getApiCallLogRepo().findOne({
      where: {
        visitId: row.visitId,
        callType: ApiCallType.BILLING_CALLBACK,
      },
      order: { id: 'DESC' },
    });
    if (billLog) {
      billingReceived = true;
      billingReceivedAt = billingReceivedAt || billLog.createdAt || null;
    }
  }
  if (
    !billingReceived &&
    (row.status === ConversionPostbackStatus.RECEIVED ||
      row.status === ConversionPostbackStatus.SENT ||
      row.status === ConversionPostbackStatus.FAILED)
  ) {
    billingReceived = true;
    billingReceivedAt = row.sentAt || row.updatedAt || null;
  }

  const vendorFired =
    Boolean(row.sentAt) ||
    row.status === ConversionPostbackStatus.SENT ||
    row.status === ConversionPostbackStatus.FAILED ||
    row.status === ConversionPostbackStatus.SKIPPED;

  let allowedConfig = null;
  try {
    if (row.campaignId && row.vendorId && getTrackingRepo) {
      const tracking = await getTrackingRepo().findOne({
        where: {
          campaignId: parseInt(row.campaignId, 10),
          vendorId: parseInt(row.vendorId, 10),
        },
      });
      if (tracking?.allowedCallbackStatuses?.trim()) {
        allowedConfig = tracking.allowedCallbackStatuses.trim();
      }
    }
    if (!allowedConfig && vendor?.allowedCallbackStatuses?.trim()) {
      allowedConfig = vendor.allowedCallbackStatuses.trim();
    }
    if (!allowedConfig && row.campaignId && getCampaignRepo) {
      const campaign = await getCampaignRepo().findOne({
        where: { id: parseInt(row.campaignId, 10) },
      });
      if (campaign?.allowedCallbackStatuses?.trim()) {
        allowedConfig = campaign.allowedCallbackStatuses.trim();
      }
    }
  } catch {
    allowedConfig = null;
  }
  const fireDecision = row.operatorStatus
    ? describeVendorFireDecision(row.operatorStatus, allowedConfig)
    : describeVendorFireDecision('', allowedConfig);
  const vendorFireSkipReason =
    billingReceived &&
    !vendorFired &&
    row.operatorStatus &&
    fireDecision &&
    !fireDecision.shouldFire
      ? fireDecision.info
      : null;

  let relatedLogs = [];
  if (row.visitId) {
    relatedLogs = await getApiCallLogRepo().find({
      where: {
        visitId: row.visitId,
        callType: In([
          ApiCallType.BILLING_CALLBACK,
          ApiCallType.VENDOR_POSTBACK,
        ]),
      },
      order: { id: 'DESC' },
      take: 10,
    });
  }

  return {
    ...serializePostback(row, vendorMap, campaignMap),
    lifecycle: {
      created: true,
      createdAt: row.createdAt,
      billingReceived,
      billingReceivedAt,
      operatorStatus: row.operatorStatus || null,
    chargeAmount: row.chargeAmount ?? null,
    chargeStatus: row.chargeStatus ?? null,
      allowedStatuses: fireDecision.allowedLabel,
      receivedStatus: row.operatorStatus || fireDecision.received || null,
      vendorFireSkipReason,
      vendorFired,
      vendorFireStatus: row.status,
      vendorName: vendor?.name || null,
      vendorCode: vendor?.code || null,
    },
    relatedLogs: relatedLogs.map((l) => ({
      id: l.id,
      callType: l.callType,
      requestUrl: l.requestUrl,
      responseStatus: l.responseStatus,
      success: l.success,
      errorMessage: l.errorMessage,
      createdAt: l.createdAt,
    })),
  };
};
