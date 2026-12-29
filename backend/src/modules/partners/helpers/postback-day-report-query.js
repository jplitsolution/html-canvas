import { In } from 'typeorm';
import {
  ConversionPostbackStatus,
} from '../../../database/entities/conversion-postback.entity.js';
import {
  VisitEventType,
} from '../../../database/entities/visit-event.entity.js';
import { ApiCallType } from '../../../database/entities/api-call-log.entity.js';
import { Visit } from '../../../database/entities/visit.entity.js';
import { maskPhone, daysAgo } from './postback-register.js';
import {
  matchesHitFilters,
  matchesNumberFilters,
  paginateItems,
  parseReportQuery,
} from './report-filters.js';
import {
  DEFAULT_TIMEZONE,
  normalizeTimezone,
  resolveRangeBounds,
} from '../../../common/zoned-day.js';
import {
  describeVendorFireDecision,
} from './operator-callback-status.js';
import { filterCampaignsByMarket, parseMultiParam } from './campaign-market.js';
import { resolveUserScope as resolveUserScopeShared } from './user-scope.js';
import { applyCampaignScope, applyCreatedAtRange as applyLogCreatedAtRange } from '../../../common/helpers/log-query.js';
import {
  DAY_REPORT_EVENT_TYPES,
  DAY_REPORT_HE_LOG_TYPES,
  DAY_REPORT_HIT_TYPES,
  DAY_REPORT_LOG_TYPES,
  buildCallbackHit,
  buildNumberStory,
  digitsMsisdn,
  emptyDayReport,
  isHeFailCgRedirect,
  summarizeHits,
  summarizeStories,
  todayYmd,
} from './postback-day-report.js';
import { dayReportFilename } from './postback-day-report-file.js';
import {
  filterHitsForExport,
  filterNumbersForExport,
  formatCsvHeaderRow,
  formatExportText,
  formatHitCsvRow,
  formatNumberCsvRow,
  numbersOnlyExport,
  postbackMatchesPageFilters,
} from './postback-export.js';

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

export const getDayReport = async (ctx, userId, query = {}) => {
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
  const timezone = normalizeTimezone(query.timezone || DEFAULT_TIMEZONE);
  let startYmd = String(query.from || query.date || todayYmd(timezone)).slice(0, 10);
  let endYmd = String(query.to || startYmd).slice(0, 10);
  if (startYmd > endYmd) {
    const swap = startYmd;
    startYmd = endYmd;
    endYmd = swap;
  }
  const MAX_RANGE_DAYS = 93;
  const startUtc = Date.parse(`${startYmd}T00:00:00Z`);
  const endUtc = Date.parse(`${endYmd}T00:00:00Z`);
  let rangeClamped = false;
  if (Number.isFinite(startUtc) && Number.isFinite(endUtc)) {
    const span = Math.round((endUtc - startUtc) / 86400000);
    if (span > MAX_RANGE_DAYS) {
      const clamped = new Date(startUtc);
      clamped.setUTCDate(clamped.getUTCDate() + MAX_RANGE_DAYS);
      endYmd = clamped.toISOString().slice(0, 10);
      rangeClamped = true;
    }
  }
  const date = startYmd;
  const endDate = endYmd;
  const { from, to } = resolveRangeBounds({ from: date, to: endDate, timezone });
  const meta = { date, timezone, from: date, to: endDate, rangeClamped };

  const { campaignIds, vendorIds, campaigns, vendors } = await resolveUserScope(userId);
  if (!campaignIds.length && !vendorIds.length) {
    return emptyDayReport(meta);
  }

  const filters = parseReportQuery(query);
  const hasMarketFilter = Boolean(
    String(query.country || '').trim() || String(query.operator || '').trim(),
  );
  const marketCampaignIds = hasMarketFilter
    ? filterCampaignsByMarket(campaigns, query).map((c) => c.id)
    : campaignIds;
  if (hasMarketFilter && !marketCampaignIds.length) {
    return emptyDayReport(meta);
  }
  if (filters.campaignId && !marketCampaignIds.includes(filters.campaignId)) {
    return emptyDayReport(meta);
  }
  if (filters.vendorId && !vendorIds.includes(filters.vendorId)) {
    return emptyDayReport(meta);
  }
  const scopedCampaignIds = filters.campaignId
    ? [filters.campaignId]
    : marketCampaignIds;
  const scopedVendorIds = filters.vendorId ? [filters.vendorId] : vendorIds;

  const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));

  const pbQ = getPostbackRepo()
    .createQueryBuilder('p')
    .where('p.createdAt BETWEEN :from AND :to', { from, to });
  // A picked offer/vendor must narrow the query. OR-ing every vendor the
  // user owns ignores the offer filter and pulls other offers into the file.
  if (filters.campaignId) {
    pbQ.andWhere('p.campaignId = :filterCampaignId', {
      filterCampaignId: filters.campaignId,
    });
  } else if (hasMarketFilter) {
    pbQ.andWhere('p.campaignId IN (:...marketCampaignIds)', {
      marketCampaignIds: scopedCampaignIds,
    });
  }
  if (filters.vendorId) {
    pbQ.andWhere('p.vendorId = :filterVendorId', {
      filterVendorId: filters.vendorId,
    });
  }
  if (!filters.campaignId && !filters.vendorId && !hasMarketFilter) {
    applyUserScope(pbQ, 'p', campaignIds, vendorIds);
  }
  if (filters.q) {
    const like = `%${filters.q}%`;
    pbQ.andWhere(
      '(p.msisdn LIKE :like OR p.clickId LIKE :like OR p.rcid LIKE :like OR p.campid LIKE :like OR p.trackingCampid LIKE :like)',
      { like },
    );
  }
  const statuses = parseMultiParam(query.status).map((v) => v.toLowerCase());
  const checksubTokens = parseMultiParam(query.checksubStatus);
  const operatorStatusFilter = String(query.operatorStatus || '').trim().toLowerCase();
  const campidFilter = String(query.campid || '').trim();
  if (statuses.length === 1) {
    pbQ.andWhere('LOWER(p.status) = :pbStatus', { pbStatus: statuses[0] });
  } else if (statuses.length > 1) {
    pbQ.andWhere('LOWER(p.status) IN (:...pbStatuses)', { pbStatuses: statuses });
  }
  if (checksubTokens.length) {
    applyChecksubStatusFilter(pbQ, checksubTokens);
  }
  if (operatorStatusFilter) {
    pbQ.andWhere('LOWER(p.operatorStatus) = :pbOperatorStatus', {
      pbOperatorStatus: operatorStatusFilter,
    });
  }
  if (campidFilter) {
    const campidLike = `%${campidFilter.replace(/[\\%_]/g, '\\$&')}%`;
    pbQ.andWhere(
      '(LOWER(p.campid) LIKE :pbCampidLike OR LOWER(p.trackingCampid) LIKE :pbCampidLike)',
      { pbCampidLike: campidLike.toLowerCase() },
    );
  }
  const hasPostbackOnlyFilter = Boolean(
    statuses.length || checksubTokens.length || operatorStatusFilter || campidFilter,
  );
  const postbacks = await pbQ.orderBy('p.id', 'DESC').getMany();

  if (hasPostbackOnlyFilter && postbacks.length === 0) {
    return emptyDayReport(meta);
  }

  const seedMsisdns = [
    ...new Set(postbacks.map((p) => digitsMsisdn(p.msisdn)).filter(Boolean)),
  ];
  const seedVisitIds = [
    ...new Set(postbacks.map((p) => p.visitId).filter(Boolean)),
  ];

  const logQ = getApiCallLogRepo()
    .createQueryBuilder('l')
    .where('l.createdAt BETWEEN :from AND :to', { from, to })
    .andWhere('l.callType IN (:...logTypes)', { logTypes: DAY_REPORT_LOG_TYPES });
  const unmatchedHits = '(l.campaignId IS NULL AND l.callType IN (:...hitTypes))';
  const hitTypes = DAY_REPORT_HIT_TYPES;
  if (filters.vendorId) {
    logQ.leftJoin(Visit, 'lv', 'lv.id = l.visitId');
    logQ.andWhere('lv.vendorId = :vendorFilter', {
      vendorFilter: filters.vendorId,
    });
  }
  if (filters.q) {
    const like = `%${filters.q}%`;
    logQ.andWhere(
      '(l.msisdn LIKE :like OR l.clickId LIKE :like OR l.rcid LIKE :like)',
      { like },
    );
  }
  if (hasPostbackOnlyFilter) {
    const parts = [];
    if (seedMsisdns.length) parts.push('l.msisdn IN (:...seedMsisdns)');
    if (seedVisitIds.length) parts.push('l.visitId IN (:...seedVisitIds)');
    if (parts.length) {
      logQ.andWhere(`(${parts.join(' OR ')})`, {
        ...(seedMsisdns.length ? { seedMsisdns } : {}),
        ...(seedVisitIds.length ? { seedVisitIds } : {}),
      });
    } else {
      logQ.andWhere('1 = 0');
    }
  } else if (scopedCampaignIds.length) {
    if (hasMarketFilter) {
      logQ.andWhere('l.campaignId IN (:...campaignIds)', {
        campaignIds: scopedCampaignIds,
      });
    } else {
      logQ.andWhere(
        `(l.campaignId IN (:...campaignIds) OR ${unmatchedHits})`,
        { campaignIds: scopedCampaignIds, hitTypes },
      );
    }
  } else if (seedMsisdns.length || seedVisitIds.length) {
    const parts = [unmatchedHits];
    if (seedMsisdns.length) parts.push('l.msisdn IN (:...seedMsisdns)');
    if (seedVisitIds.length) parts.push('l.visitId IN (:...seedVisitIds)');
    logQ.andWhere(`(${parts.join(' OR ')})`, {
      hitTypes,
      ...(seedMsisdns.length ? { seedMsisdns } : {}),
      ...(seedVisitIds.length ? { seedVisitIds } : {}),
    });
  } else {
    logQ.andWhere(unmatchedHits, { hitTypes });
  }
  const logs = await logQ.orderBy('l.id', 'ASC').getMany();

  let events = [];
  if (scopedCampaignIds.length && !hasPostbackOnlyFilter) {
    const eventQ = getVisitEventRepo()
      .createQueryBuilder('e')
      .innerJoinAndSelect('e.visit', 'v')
      .where('e.createdAt BETWEEN :from AND :to', { from, to })
      .andWhere('e.eventType IN (:...eventTypes)', {
        eventTypes: DAY_REPORT_EVENT_TYPES,
      })
      .andWhere('v.campaignId IN (:...campaignIds)', {
        campaignIds: scopedCampaignIds,
      });
    if (filters.vendorId) {
      eventQ.andWhere('v.vendorId = :vendorFilter', {
        vendorFilter: filters.vendorId,
      });
    }
    events = await eventQ.orderBy('e.id', 'ASC').getMany();
  }

  const byMsisdn = new Map();
  const byVisit = new Map();
  const heLogTypes = new Set(DAY_REPORT_HE_LOG_TYPES);
  const seedCallTypes = new Set(DAY_REPORT_HIT_TYPES.concat([ApiCallType.HE_REDIRECT]));

  const ensure = (raw) => {
    const msisdn = digitsMsisdn(raw);
    if (!msisdn) return null;
    if (!byMsisdn.has(msisdn)) {
      byMsisdn.set(msisdn, { msisdn, postback: null, logs: [], events: [] });
    }
    return byMsisdn.get(msisdn);
  };

  const ensureVisit = (visitId, fallbackKey) => {
    const key = visitId ? `visit:${visitId}` : fallbackKey;
    if (!key) return null;
    if (!byVisit.has(key)) {
      byVisit.set(key, {
        msisdn: '',
        visitId: visitId || null,
        postback: null,
        logs: [],
        events: [],
      });
    }
    return byVisit.get(key);
  };

  const putInBucket = (msisdn, visitId, clickId, postbackId) => {
    const digits = digitsMsisdn(msisdn);
    if (digits) return ensure(digits);
    return ensureVisit(
      visitId,
      clickId ? `click:${clickId}` : postbackId ? `pb:${postbackId}` : null,
    );
  };

  for (const row of postbacks) {
    const bucket = putInBucket(row.msisdn, row.visitId, row.clickId, row.id);
    if (!bucket) continue;
    if (!bucket.postback || Number(row.id) > Number(bucket.postback.id)) {
      bucket.postback = row;
    }
  }
  for (const log of logs) {
    const msisdn = digitsMsisdn(log.msisdn);
    if (!msisdn) continue;
    if (seedCallTypes.has(log.callType)) {
      const bucket = ensure(msisdn);
      if (bucket) bucket.logs.push(log);
      continue;
    }
    const existing = byMsisdn.get(msisdn);
    if (existing) existing.logs.push(log);
  }

  const visitToMsisdn = new Map();
  const rememberVisit = (bucket) => {
    const fromPb = bucket.postback?.visitId || bucket.visitId;
    if (fromPb) visitToMsisdn.set(Number(fromPb), bucket);
    for (const log of bucket.logs) {
      if (log.visitId) visitToMsisdn.set(Number(log.visitId), bucket);
    }
  };
  for (const bucket of byMsisdn.values()) rememberVisit(bucket);
  for (const bucket of byVisit.values()) rememberVisit(bucket);

  for (const log of logs) {
    if (digitsMsisdn(log.msisdn)) continue;
    if (!isHeFailCgRedirect(log)) continue;
    const vid = log.visitId ? Number(log.visitId) : null;
    if (vid && visitToMsisdn.has(vid)) {
      visitToMsisdn.get(vid).logs.push(log);
      continue;
    }
    const bucket = ensureVisit(vid, log.id ? `log:${log.id}` : null);
    if (bucket) bucket.logs.push(log);
  }

  for (const log of logs) {
    if (digitsMsisdn(log.msisdn)) continue;
    if (!heLogTypes.has(log.callType) || isHeFailCgRedirect(log)) continue;
    const vid = log.visitId ? Number(log.visitId) : null;
    if (!vid) continue;
    if (visitToMsisdn.has(vid)) {
      visitToMsisdn.get(vid).logs.push(log);
      continue;
    }
    const bucket = byVisit.get(`visit:${vid}`);
    if (bucket) bucket.logs.push(log);
  }

  for (const log of logs) {
    if (digitsMsisdn(log.msisdn)) continue;
    if (
      log.callType !== ApiCallType.BILLING_CALLBACK &&
      log.callType !== ApiCallType.VENDOR_POSTBACK
    ) {
      continue;
    }
    const vid = log.visitId ? Number(log.visitId) : null;
    if (vid && visitToMsisdn.has(vid)) {
      visitToMsisdn.get(vid).logs.push(log);
      continue;
    }
    const bucket = ensureVisit(
      vid,
      log.clickId ? `click:${log.clickId}` : log.id ? `log:${log.id}` : null,
    );
    if (bucket) bucket.logs.push(log);
  }

  for (const ev of events) {
    const phone = ev.visit?.phone;
    let bucket = ensure(phone);
    if (!bucket) {
      const vid = ev.visitId || ev.visit?.id;
      if (vid && visitToMsisdn.has(Number(vid))) {
        bucket = visitToMsisdn.get(Number(vid));
      } else if (vid) {
        bucket = ensureVisit(Number(vid));
      }
    }
    if (!bucket) continue;
    bucket.events.push(ev);
  }

  const buckets = [...byMsisdn.values(), ...byVisit.values()];

  const missingMsisdns = [...byMsisdn.values()]
    .filter((b) => !b.postback)
    .map((b) => b.msisdn);
  if (missingMsisdns.length && filters.exportType !== 'conversions') {
    const extra = [];
    for (let i = 0; i < missingMsisdns.length; i += 1000) {
      const chunk = missingMsisdns.slice(i, i + 1000);
      const rows = await getPostbackRepo().find({
        where: { msisdn: In(chunk) },
      });
      extra.push(...rows);
    }
    for (const row of extra) {
      const bucket = ensure(row.msisdn);
      if (!bucket) continue;
      const rowCampaignId = row.campaignId ? Number(row.campaignId) : null;
      const rowVendorId = row.vendorId ? Number(row.vendorId) : null;
      if (filters.campaignId && rowCampaignId !== Number(filters.campaignId)) {
        continue;
      }
      if (filters.vendorId && rowVendorId !== Number(filters.vendorId)) {
        continue;
      }
      const inScope =
        (rowCampaignId && scopedCampaignIds.includes(rowCampaignId)) ||
        (rowVendorId && scopedVendorIds.includes(rowVendorId));
      if (!inScope) continue;
      if (!bucket.postback || Number(row.id) > Number(bucket.postback.id)) {
        bucket.postback = row;
      }
    }
  }

  const missingVids = [
    ...new Set(
      buckets
        .map((b) => b.postback?.vendorId)
        .filter((id) => id && !vendorMap[id]),
    ),
  ];
  if (missingVids.length) {
    const extraVendors = await getVendorRepo().find({
      where: { id: In(missingVids), userId },
    });
    for (const v of extraVendors) vendorMap[v.id] = v;
  }

  const campaignIdsNeeded = [
    ...new Set(
      buckets
        .flatMap((b) => [
          b.postback?.campaignId,
          ...b.logs.map((l) => l.campaignId),
        ])
        .filter(Boolean),
    ),
  ];
  const campaignMap = {};
  if (campaignIdsNeeded.length) {
    const campaigns = await getCampaignRepo().find({
      where: { id: In(campaignIdsNeeded), userId },
      select: ['id', 'name'],
    });
    for (const c of campaigns) campaignMap[c.id] = c;
  }

  let numbers = buckets.map((bucket) => {
    const campaignId =
      bucket.postback?.campaignId ||
      bucket.logs.find((l) => l.campaignId)?.campaignId ||
      null;
    return buildNumberStory({
      msisdn: bucket.msisdn,
      postback: bucket.postback,
      logs: bucket.logs,
      events: bucket.events,
      vendor: bucket.postback?.vendorId
        ? vendorMap[bucket.postback.vendorId]
        : null,
      campaign: campaignId ? campaignMap[campaignId] : null,
    });
  });

  numbers.sort((a, b) => {
    const at = Date.parse(
      a.queuedAt || a.heRedirectedAt || a.billingReceivedAt || a.vendorFiredAt || 0,
    );
    const bt = Date.parse(
      b.queuedAt || b.heRedirectedAt || b.billingReceivedAt || b.vendorFiredAt || 0,
    );
    return (Number.isNaN(bt) ? 0 : bt) - (Number.isNaN(at) ? 0 : at);
  });

  let hits = logs
    .filter((l) => DAY_REPORT_HIT_TYPES.includes(l.callType))
    .map((l) => buildCallbackHit(l, timezone));

  const hitVisitIds = [
    ...new Set(hits.map((h) => h.visitId).filter(Boolean)),
  ];
  if (hitVisitIds.length) {
    const visits = [];
    for (let i = 0; i < hitVisitIds.length; i += 1000) {
      const chunk = hitVisitIds.slice(i, i + 1000);
      const rows = await getVisitRepo().find({
        where: { id: In(chunk) },
        select: ['id', 'vendorId', 'campaignId'],
      });
      visits.push(...rows);
    }
    const visitMap = Object.fromEntries(visits.map((v) => [v.id, v]));
    hits = hits.map((hit) => {
      const visit = hit.visitId ? visitMap[hit.visitId] : null;
      return {
        ...hit,
        vendorId: hit.vendorId || visit?.vendorId || null,
        campaignId: hit.campaignId || visit?.campaignId || null,
      };
    });
  }

  let filteredNumbers = numbers.filter((row) =>
    matchesNumberFilters(row, filters),
  );
  let filteredHits = hits.filter((hit) => matchesHitFilters(hit, filters));
  filteredNumbers = filterNumbersForExport(
    filteredNumbers,
    filters.exportType,
    from,
    to,
    filteredHits,
  );
  filteredHits = filterHitsForExport(
    filteredHits,
    filters.exportType,
    filteredNumbers,
  );
  const summary = {
    ...summarizeStories(filteredNumbers),
    ...summarizeHits(filteredHits),
  };

  const exportMode =
    filters.writeFile ||
    ['csv', 'txt', 'text'].includes(String(query.format || '').toLowerCase());
  const view = filters.view || 'numbers';
  let pageNumbers = filteredNumbers;
  let pageHits = filteredHits;
  let paging = {
    total: view === 'hits' ? filteredHits.length : filteredNumbers.length,
    page: 1,
    limit: view === 'hits' ? filteredHits.length : filteredNumbers.length,
    totalPages: 1,
  };
  if (!exportMode) {
    if (view === 'hits') {
      paging = paginateItems(filteredHits, filters.page, filters.limit);
      pageHits = paging.items;
      pageNumbers = [];
    } else {
      paging = paginateItems(filteredNumbers, filters.page, filters.limit);
      pageNumbers = paging.items;
      pageHits = [];
    }
  }

  const generatedAt = new Date().toISOString();
  const payload = {
    date,
    timezone,
    from: date,
    to: endDate,
    generatedAt,
    truncated: false,
    rangeClamped: Boolean(rangeClamped),
    summary,
    numbers: pageNumbers,
    hits: pageHits,
    view,
    total: paging.total,
    page: paging.page,
    limit: paging.limit,
    totalPages: paging.totalPages,
    filters: {
      campaignId: filters.campaignId,
      vendorId: filters.vendorId,
      outcome: filters.outcome,
      hitType: filters.hitType,
      q: filters.q,
      view,
      exportType: filters.exportType,
      rowMode: filters.rowMode,
      columnMode: filters.columnMode,
      columns: filters.columns,
    },
  };
  payload.text = formatExportText(
    { ...payload, numbers: filteredNumbers, hits: filteredHits },
    filters,
    timezone,
  );
  return payload;
};

export const streamDayReportCsv = async (ctx, userId, query = {}, res) => {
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
  const timezone = normalizeTimezone(query.timezone || DEFAULT_TIMEZONE);
  let startYmd = String(query.from || query.date || todayYmd(timezone)).slice(0, 10);
  let endYmd = String(query.to || startYmd).slice(0, 10);
  if (startYmd > endYmd) {
    const swap = startYmd;
    startYmd = endYmd;
    endYmd = swap;
  }
  const { from, to } = resolveRangeBounds({ from: startYmd, to: endYmd, timezone });
  const exportOpts = parseReportQuery({ ...query, format: query.format || 'csv' });
  const filename = dayReportFilename(startYmd, endYmd, 'csv', exportOpts.exportType);
  const csvHeaderRow = formatCsvHeaderRow(exportOpts);
  const exportedMsisdns = new Set();

  const csvLineForStory = (story) => {
    if (numbersOnlyExport(exportOpts)) {
      const digits = digitsMsisdn(story.msisdn);
      if (!digits || exportedMsisdns.has(digits)) return null;
      exportedMsisdns.add(digits);
      return digits;
    }
    return formatNumberCsvRow(story, exportOpts, timezone);
  };

  let clientClosed = false;
  const onClose = () => {
    clientClosed = true;
  };
  res.on('close', onClose);

  const writeChunk = async (chunk) => {
    if (!chunk || clientClosed || res.writableEnded) return;
    const ok = res.write(chunk);
    if (!ok && !clientClosed && !res.writableEnded) {
      await new Promise((resolve) => {
        const done = () => {
          res.off('drain', done);
          res.off('close', done);
          resolve();
        };
        res.once('drain', done);
        res.once('close', done);
      });
    }
  };

  try {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    await writeChunk(`\uFEFF${csvHeaderRow}\n`);

    const { campaignIds, vendorIds, campaigns, vendors } = await resolveUserScope(userId);
    if (!campaignIds.length && !vendorIds.length) {
      return;
    }

    const filters = exportOpts;
    const hasMarketFilter = Boolean(
      String(query.country || '').trim() || String(query.operator || '').trim(),
    );
    const marketCampaignIds = hasMarketFilter
      ? filterCampaignsByMarket(campaigns, query).map((c) => c.id)
      : campaignIds;
    if (hasMarketFilter && !marketCampaignIds.length) {
      return;
    }
    if (filters.campaignId && !marketCampaignIds.includes(filters.campaignId)) {
      return;
    }
    if (filters.vendorId && !vendorIds.includes(filters.vendorId)) {
      return;
    }
    const scopedCampaignIds = filters.campaignId
      ? [filters.campaignId]
      : marketCampaignIds;
    const scopedVendorIds = filters.vendorId ? [filters.vendorId] : vendorIds;

    const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));
    const campaignMap = Object.fromEntries(campaigns.map((c) => [c.id, c]));

    const statuses = parseMultiParam(query.status).map((v) => v.toLowerCase());
    const checksubTokens = parseMultiParam(query.checksubStatus);
    const operatorStatusFilter = String(query.operatorStatus || '').trim().toLowerCase();
    const campidFilter = String(query.campid || '').trim();
    const hasPostbackOnlyFilter = Boolean(
      statuses.length || checksubTokens.length || operatorStatusFilter || campidFilter,
    );

    const BATCH_SIZE = 2000;
    const seenMsisdns = new Set();
    const seenVisitIds = new Set();
    const csvLogTypes = [
      ApiCallType.BILLING_CALLBACK,
      ApiCallType.VENDOR_POSTBACK,
      ApiCallType.HE_REDIRECT,
    ];

    // Helper to fetch missing vendors/campaigns lazily into maps
    const ensureMetadata = async (vids, cids) => {
      const missingVids = [...new Set(vids.filter((id) => id && !vendorMap[id]))];
      if (missingVids.length) {
        const extra = await getVendorRepo().find({
          where: { id: In(missingVids), userId },
          select: ['id', 'name', 'code'],
        });
        for (const v of extra) vendorMap[v.id] = v;
      }
      const missingCids = [...new Set(cids.filter((id) => id && !campaignMap[id]))];
      if (missingCids.length) {
        const extra = await getCampaignRepo().find({
          where: { id: In(missingCids), userId },
          select: ['id', 'name'],
        });
        for (const c of extra) campaignMap[c.id] = c;
      }
    };

    // Pass 1: stream conversion_postbacks in keyset batches (ORDER BY id DESC)
    let pbCursorId = null;
    const runPass1 =
      exportOpts.rowMode !== 'hits' && exportOpts.exportType !== 'callbacks';
    while (runPass1 && !clientClosed) {
      const pbQ = getPostbackRepo()
        .createQueryBuilder('p')
        .select([
          'p.id',
          'p.visitId',
          'p.campaignId',
          'p.vendorId',
          'p.msisdn',
          'p.campid',
          'p.trackingCampid',
          'p.clickId',
          'p.rcid',
          'p.offerCode',
          'p.status',
          'p.operatorStatus',
          'p.chargeAmount',
          'p.chargeStatus',
          'p.httpStatus',
          'p.errorMessage',
          'p.sentAt',
          'p.createdAt',
          'p.updatedAt',
          'p.delayedChecksubStatus',
          'p.delayedChecksubOutcome',
        ])
        .where('p.createdAt BETWEEN :from AND :to', { from, to });

      if (filters.campaignId) {
        pbQ.andWhere('p.campaignId = :filterCampaignId', {
          filterCampaignId: filters.campaignId,
        });
      } else if (hasMarketFilter) {
        pbQ.andWhere('p.campaignId IN (:...marketCampaignIds)', {
          marketCampaignIds: scopedCampaignIds,
        });
      }
      if (filters.vendorId) {
        pbQ.andWhere('p.vendorId = :filterVendorId', {
          filterVendorId: filters.vendorId,
        });
      }
      if (!filters.campaignId && !filters.vendorId && !hasMarketFilter) {
        applyUserScope(pbQ, 'p', campaignIds, vendorIds);
      }
      if (filters.q) {
        const like = `%${filters.q}%`;
        pbQ.andWhere(
          '(p.msisdn LIKE :like OR p.clickId LIKE :like OR p.rcid LIKE :like OR p.campid LIKE :like OR p.trackingCampid LIKE :like)',
          { like },
        );
      }
      if (statuses.length === 1) {
        pbQ.andWhere('LOWER(p.status) = :pbStatus', { pbStatus: statuses[0] });
      } else if (statuses.length > 1) {
        pbQ.andWhere('LOWER(p.status) IN (:...pbStatuses)', { pbStatuses: statuses });
      }
      if (checksubTokens.length) {
        applyChecksubStatusFilter(pbQ, checksubTokens);
      }
      if (operatorStatusFilter) {
        pbQ.andWhere('LOWER(p.operatorStatus) = :pbOperatorStatus', {
          pbOperatorStatus: operatorStatusFilter,
        });
      }
      if (campidFilter) {
        const campidLike = `%${campidFilter.replace(/[\\%_]/g, '\\$&')}%`;
        pbQ.andWhere(
          '(LOWER(p.campid) LIKE :pbCampidLike OR LOWER(p.trackingCampid) LIKE :pbCampidLike)',
          { pbCampidLike: campidLike.toLowerCase() },
        );
      }
      if (pbCursorId !== null) {
        pbQ.andWhere('p.id < :pbCursorId', { pbCursorId });
      }

      const batch = await pbQ.orderBy('p.id', 'DESC').take(BATCH_SIZE).getMany();
      if (!batch.length || clientClosed) break;
      pbCursorId = batch[batch.length - 1].id;

      const batchMsisdns = [];
      const batchVisitIds = [];
      const logsByMsisdn = new Map();
      const logsByVisit = new Map();
      const eventsByVisit = new Map();

      for (const p of batch) {
        const digits = digitsMsisdn(p.msisdn);
        if (digits) {
          seenMsisdns.add(digits);
          batchMsisdns.push(digits);
        }
        if (p.visitId) {
          const vid = Number(p.visitId);
          seenVisitIds.add(vid);
          batchVisitIds.push(vid);
        }
      }

      // Fetch lightweight logs only for this batch's msisdns / visitIds
      const uniqueMsisdns = [...new Set(batchMsisdns)];
      const uniqueVisitIds = [...new Set(batchVisitIds)];
      if (uniqueMsisdns.length || uniqueVisitIds.length) {
        const logQ = getApiCallLogRepo()
          .createQueryBuilder('l')
          .select([
            'l.id',
            'l.visitId',
            'l.campaignId',
            'l.msisdn',
            'l.clickId',
            'l.rcid',
            'l.callType',
            'l.requestUrl',
            'l.requestBody',
            'l.responseStatus',
            'l.success',
            'l.errorMessage',
            'l.createdAt',
          ])
          .where('l.createdAt BETWEEN :from AND :to', { from, to })
          .andWhere('l.callType IN (:...csvLogTypes)', { csvLogTypes });
        const matchParts = [];
        const matchParams = {};
        if (uniqueMsisdns.length) {
          matchParts.push('l.msisdn IN (:...uniqueMsisdns)');
          matchParams.uniqueMsisdns = uniqueMsisdns;
        }
        if (uniqueVisitIds.length) {
          matchParts.push('l.visitId IN (:...uniqueVisitIds)');
          matchParams.uniqueVisitIds = uniqueVisitIds;
        }
        logQ.andWhere(`(${matchParts.join(' OR ')})`, matchParams);
        const batchLogs = await logQ.orderBy('l.id', 'ASC').getMany();
        for (const log of batchLogs) {
          const d = digitsMsisdn(log.msisdn);
          if (d) {
            if (!logsByMsisdn.has(d)) logsByMsisdn.set(d, []);
            logsByMsisdn.get(d).push(log);
          }
          if (log.visitId) {
            const vid = Number(log.visitId);
            if (!logsByVisit.has(vid)) logsByVisit.set(vid, []);
            logsByVisit.get(vid).push(log);
          }
        }
      }

      if (uniqueVisitIds.length && !hasPostbackOnlyFilter) {
        const batchEvents = await getVisitEventRepo()
          .createQueryBuilder('e')
          .select(['e.id', 'e.visitId', 'e.eventType', 'e.createdAt'])
          .where('e.visitId IN (:...uniqueVisitIds)', { uniqueVisitIds })
          .andWhere('e.createdAt BETWEEN :from AND :to', { from, to })
          .andWhere('e.eventType IN (:...eventTypes)', {
            eventTypes: DAY_REPORT_EVENT_TYPES,
          })
          .orderBy('e.id', 'ASC')
          .getMany();
        for (const ev of batchEvents) {
          const vid = Number(ev.visitId);
          if (!eventsByVisit.has(vid)) eventsByVisit.set(vid, []);
          eventsByVisit.get(vid).push(ev);
        }
      }

      await ensureMetadata(
        batch.map((p) => p.vendorId),
        batch.map((p) => p.campaignId),
      );

      const lines = [];
      for (const p of batch) {
        const d = digitsMsisdn(p.msisdn);
        const vid = p.visitId ? Number(p.visitId) : null;
        const logs = [];
        const usedLogIds = new Set();
        if (d && logsByMsisdn.has(d)) {
          for (const l of logsByMsisdn.get(d)) {
            if (!usedLogIds.has(l.id)) {
              usedLogIds.add(l.id);
              logs.push(l);
            }
          }
        }
        if (vid && logsByVisit.has(vid)) {
          for (const l of logsByVisit.get(vid)) {
            if (!usedLogIds.has(l.id)) {
              usedLogIds.add(l.id);
              logs.push(l);
            }
          }
        }
        const events = vid && eventsByVisit.has(vid) ? eventsByVisit.get(vid) : [];
        const story = buildNumberStory({
          msisdn: d || p.msisdn,
          postback: p,
          logs,
          events,
          vendor: p.vendorId ? vendorMap[p.vendorId] : null,
          campaign: p.campaignId ? campaignMap[p.campaignId] : null,
          includeTimeline: false,
        });
        if (matchesNumberFilters(story, filters)) {
          const line = csvLineForStory(story);
          if (line) lines.push(line);
        }
      }
      if (lines.length) {
        await writeChunk(`${lines.join('\n')}\n`);
      }
      if (batch.length < BATCH_SIZE) break;
    }

    // Pass 2: stream remaining activity (callbacks / vendor fires / HE fail->CG)
    // whose conversion_postbacks row was NOT created in this date range.
    // callbacks mode streams every in-range hit, including later lifecycle on old MSISDNs.
    const runPass2 =
      exportOpts.rowMode !== 'hits' &&
      (exportOpts.exportType === 'callbacks' ||
        (exportOpts.exportType === 'full' && !hasPostbackOnlyFilter));
    if (runPass2 && !clientClosed) {
      const unmatchedHits = '(l.campaignId IS NULL AND l.callType IN (:...hitTypes))';
      let logCursorId = null;

      while (!clientClosed) {
        const logQ = getApiCallLogRepo()
          .createQueryBuilder('l')
          .select([
            'l.id',
            'l.visitId',
            'l.campaignId',
            'l.msisdn',
            'l.clickId',
            'l.rcid',
            'l.callType',
            'l.requestUrl',
            'l.requestBody',
            'l.responseStatus',
            'l.success',
            'l.errorMessage',
            'l.createdAt',
          ])
          .where('l.createdAt BETWEEN :from AND :to', { from, to })
          .andWhere('l.callType IN (:...csvLogTypes)', { csvLogTypes });

        if (filters.vendorId) {
          logQ.leftJoin(Visit, 'lv', 'lv.id = l.visitId');
          logQ.andWhere('lv.vendorId = :vendorFilter', {
            vendorFilter: filters.vendorId,
          });
        }
        if (filters.q) {
          const like = `%${filters.q}%`;
          logQ.andWhere(
            '(l.msisdn LIKE :like OR l.clickId LIKE :like OR l.rcid LIKE :like)',
            { like },
          );
        }
        if (scopedCampaignIds.length) {
          if (hasMarketFilter) {
            logQ.andWhere('l.campaignId IN (:...campaignIds)', {
              campaignIds: scopedCampaignIds,
            });
          } else {
            logQ.andWhere(
              `(l.campaignId IN (:...campaignIds) OR ${unmatchedHits})`,
              { campaignIds: scopedCampaignIds, hitTypes: DAY_REPORT_HIT_TYPES },
            );
          }
        } else {
          logQ.andWhere(unmatchedHits, { hitTypes: DAY_REPORT_HIT_TYPES });
        }
        if (logCursorId !== null) {
          logQ.andWhere('l.id < :logCursorId', { logCursorId });
        }

        const batchLogs = await logQ.orderBy('l.id', 'DESC').take(BATCH_SIZE).getMany();
        if (!batchLogs.length || clientClosed) break;
        logCursorId = batchLogs[batchLogs.length - 1].id;

        const extraBuckets = new Map();
        const lookupMsisdns = [];

        for (const log of batchLogs) {
          if (log.callType === ApiCallType.HE_REDIRECT && !isHeFailCgRedirect(log)) {
            continue;
          }
          const digits = digitsMsisdn(log.msisdn);
          const vid = log.visitId ? Number(log.visitId) : null;
          if ((digits && seenMsisdns.has(digits)) || (vid && seenVisitIds.has(vid))) {
            continue;
          }
          const key = digits
            ? `m:${digits}`
            : vid
              ? `v:${vid}`
              : log.clickId
                ? `c:${log.clickId}`
                : `l:${log.id}`;
          if (!extraBuckets.has(key)) {
            extraBuckets.set(key, {
              msisdn: digits,
              visitId: vid,
              postback: null,
              logs: [],
              events: [],
            });
            if (digits) lookupMsisdns.push(digits);
          }
          extraBuckets.get(key).logs.push(log);
        }

        if (!extraBuckets.size) {
          if (batchLogs.length < BATCH_SIZE) break;
          continue;
        }

        // Mark seen so later batches won't duplicate
        for (const b of extraBuckets.values()) {
          if (b.msisdn) seenMsisdns.add(b.msisdn);
          if (b.visitId) seenVisitIds.add(b.visitId);
        }

        if (lookupMsisdns.length) {
          const uniqueLookup = [...new Set(lookupMsisdns)];
          for (let i = 0; i < uniqueLookup.length; i += 1000) {
            const chunk = uniqueLookup.slice(i, i + 1000);
            const rows = await getPostbackRepo().find({
              where: { msisdn: In(chunk) },
              select: [
                'id',
                'visitId',
                'campaignId',
                'vendorId',
                'msisdn',
                'campid',
                'trackingCampid',
                'clickId',
                'rcid',
                'offerCode',
                'status',
                'httpStatus',
                'errorMessage',
                'sentAt',
                'createdAt',
                'updatedAt',
                'operatorStatus',
                'chargeAmount',
                'chargeStatus',
                'delayedChecksubStatus',
                'delayedChecksubOutcome',
              ],
            });
            for (const row of rows) {
              const d = digitsMsisdn(row.msisdn);
              const bucket = extraBuckets.get(`m:${d}`);
              if (!bucket) continue;
              const rowCampaignId = row.campaignId ? Number(row.campaignId) : null;
              const rowVendorId = row.vendorId ? Number(row.vendorId) : null;
              if (filters.campaignId && rowCampaignId !== Number(filters.campaignId)) {
                continue;
              }
              if (filters.vendorId && rowVendorId !== Number(filters.vendorId)) {
                continue;
              }
              const inScope =
                (rowCampaignId && scopedCampaignIds.includes(rowCampaignId)) ||
                (rowVendorId && scopedVendorIds.includes(rowVendorId));
              if (!inScope) continue;
              if (!bucket.postback || Number(row.id) > Number(bucket.postback.id)) {
                bucket.postback = row;
              }
            }
          }
        }

        const bucketList = [...extraBuckets.values()];
        await ensureMetadata(
          bucketList.map((b) => b.postback?.vendorId),
          bucketList.flatMap((b) => [
            b.postback?.campaignId,
            ...b.logs.map((l) => l.campaignId),
          ]),
        );

        const lines = [];
        for (const bucket of bucketList) {
          const hasHit = bucket.logs.some(
            (l) =>
              l.callType === ApiCallType.BILLING_CALLBACK ||
              l.callType === ApiCallType.VENDOR_POSTBACK,
          );
          if (exportOpts.exportType === 'callbacks' && !hasHit) continue;
          if (
            hasPostbackOnlyFilter &&
            !postbackMatchesPageFilters(bucket.postback, query, filters)
          ) {
            continue;
          }
          const campaignId =
            bucket.postback?.campaignId ||
            bucket.logs.find((l) => l.campaignId)?.campaignId ||
            null;
          const story = buildNumberStory({
            msisdn: bucket.msisdn,
            postback: bucket.postback,
            logs: bucket.logs,
            events: bucket.events,
            vendor: bucket.postback?.vendorId
              ? vendorMap[bucket.postback.vendorId]
              : null,
            campaign: campaignId ? campaignMap[campaignId] : null,
            includeTimeline: false,
          });
          if (matchesNumberFilters(story, filters)) {
            const line = csvLineForStory(story);
            if (line) lines.push(line);
          }
        }
        if (lines.length) {
          await writeChunk(`${lines.join('\n')}\n`);
        }
        if (batchLogs.length < BATCH_SIZE) break;
      }
    }

    if (exportOpts.rowMode === 'hits' && !clientClosed) {
      const conversionMsisdns = new Set();
      const conversionVisitIds = new Set();
      if (exportOpts.exportType === 'conversions') {
        let keyCursor = null;
        while (!clientClosed) {
          const keyQ = getPostbackRepo()
            .createQueryBuilder('p')
            .select(['p.id', 'p.msisdn', 'p.visitId'])
            .where('p.createdAt BETWEEN :from AND :to', { from, to });
          if (filters.campaignId) {
            keyQ.andWhere('p.campaignId = :filterCampaignId', {
              filterCampaignId: filters.campaignId,
            });
          } else if (hasMarketFilter) {
            keyQ.andWhere('p.campaignId IN (:...marketCampaignIds)', {
              marketCampaignIds: scopedCampaignIds,
            });
          }
          if (filters.vendorId) {
            keyQ.andWhere('p.vendorId = :filterVendorId', {
              filterVendorId: filters.vendorId,
            });
          }
          if (!filters.campaignId && !filters.vendorId && !hasMarketFilter) {
            applyUserScope(keyQ, 'p', campaignIds, vendorIds);
          }
          if (filters.q) {
            const like = `%${filters.q}%`;
            keyQ.andWhere(
              '(p.msisdn LIKE :like OR p.clickId LIKE :like OR p.rcid LIKE :like OR p.campid LIKE :like OR p.trackingCampid LIKE :like)',
              { like },
            );
          }
          if (statuses.length === 1) {
            keyQ.andWhere('LOWER(p.status) = :pbStatus', { pbStatus: statuses[0] });
          } else if (statuses.length > 1) {
            keyQ.andWhere('LOWER(p.status) IN (:...pbStatuses)', { pbStatuses: statuses });
          }
          if (checksubTokens.length) applyChecksubStatusFilter(keyQ, checksubTokens);
          if (operatorStatusFilter) {
            keyQ.andWhere('LOWER(p.operatorStatus) = :pbOperatorStatus', {
              pbOperatorStatus: operatorStatusFilter,
            });
          }
          if (campidFilter) {
            const campidLike = `%${campidFilter.replace(/[\\%_]/g, '\\$&')}%`;
            keyQ.andWhere(
              '(LOWER(p.campid) LIKE :pbCampidLike OR LOWER(p.trackingCampid) LIKE :pbCampidLike)',
              { pbCampidLike: campidLike.toLowerCase() },
            );
          }
          if (keyCursor !== null) keyQ.andWhere('p.id < :keyCursor', { keyCursor });
          const keyBatch = await keyQ.orderBy('p.id', 'DESC').take(BATCH_SIZE).getMany();
          if (!keyBatch.length) break;
          keyCursor = keyBatch[keyBatch.length - 1].id;
          for (const row of keyBatch) {
            const digits = digitsMsisdn(row.msisdn);
            if (digits) conversionMsisdns.add(digits);
            if (row.visitId) conversionVisitIds.add(Number(row.visitId));
          }
          if (keyBatch.length < BATCH_SIZE) break;
        }
      }

      const unmatchedHits = '(l.campaignId IS NULL AND l.callType IN (:...hitTypes))';
      let hitCursorId = null;
      while (!clientClosed) {
        const hitQ = getApiCallLogRepo()
          .createQueryBuilder('l')
          .select([
            'l.id',
            'l.visitId',
            'l.campaignId',
            'l.msisdn',
            'l.clickId',
            'l.rcid',
            'l.callType',
            'l.requestUrl',
            'l.requestBody',
            'l.responseStatus',
            'l.success',
            'l.errorMessage',
            'l.createdAt',
          ])
          .where('l.createdAt BETWEEN :from AND :to', { from, to })
          .andWhere('l.callType IN (:...hitTypes)', { hitTypes: DAY_REPORT_HIT_TYPES });
        if (filters.vendorId) {
          hitQ.leftJoin(Visit, 'lv', 'lv.id = l.visitId');
          hitQ.andWhere('lv.vendorId = :vendorFilter', {
            vendorFilter: filters.vendorId,
          });
        }
        if (filters.q) {
          const like = `%${filters.q}%`;
          hitQ.andWhere(
            '(l.msisdn LIKE :like OR l.clickId LIKE :like OR l.rcid LIKE :like)',
            { like },
          );
        }
        if (scopedCampaignIds.length) {
          if (hasMarketFilter) {
            hitQ.andWhere('l.campaignId IN (:...campaignIds)', {
              campaignIds: scopedCampaignIds,
            });
          } else {
            hitQ.andWhere(
              `(l.campaignId IN (:...campaignIds) OR ${unmatchedHits})`,
              { campaignIds: scopedCampaignIds, hitTypes: DAY_REPORT_HIT_TYPES },
            );
          }
        } else {
          hitQ.andWhere(unmatchedHits, { hitTypes: DAY_REPORT_HIT_TYPES });
        }
        if (hitCursorId !== null) hitQ.andWhere('l.id < :hitCursorId', { hitCursorId });
        const hitBatch = await hitQ.orderBy('l.id', 'DESC').take(BATCH_SIZE).getMany();
        if (!hitBatch.length || clientClosed) break;
        hitCursorId = hitBatch[hitBatch.length - 1].id;

        const lines = [];
        for (const log of hitBatch) {
          const hit = buildCallbackHit(log, timezone);
          if (!matchesHitFilters(hit, filters)) continue;
          if (exportOpts.exportType === 'conversions') {
            const digits = digitsMsisdn(hit.msisdn);
            const visitOk = hit.visitId && conversionVisitIds.has(Number(hit.visitId));
            if (!(digits && conversionMsisdns.has(digits)) && !visitOk) continue;
          }
          if (numbersOnlyExport(exportOpts)) {
            const digits = digitsMsisdn(hit.msisdn);
            if (!digits || exportedMsisdns.has(digits)) continue;
            exportedMsisdns.add(digits);
            lines.push(digits);
          } else {
            lines.push(formatHitCsvRow(hit, exportOpts, timezone));
          }
        }
        if (lines.length) await writeChunk(`${lines.join('\n')}\n`);
        if (hitBatch.length < BATCH_SIZE) break;
      }
    }
  } finally {
    res.off('close', onClose);
    if (!clientClosed && !res.writableEnded) {
      res.end();
    }
  }
};
