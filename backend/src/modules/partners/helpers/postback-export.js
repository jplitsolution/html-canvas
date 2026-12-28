import { DEFAULT_TIMEZONE, normalizeTimezone } from '../../../common/zoned-day.js';
import {
  DAY_REPORT_CSV_HEADERS,
  digitsMsisdn,
  formatDayReportCsvRow,
  formatDayReportText,
  formatDelayedChecksubValue,
  formatHitLogLine,
  formatInZone,
} from './postback-day-report.js';

export const COMPACT_CSV_HEADERS = [
  'msisdn',
  'status',
  'campaign',
  'vendor',
  'queued_at',
  'billing_received_at',
  'vendor_fired_at',
];

export const NUMBERS_CSV_HEADERS = ['msisdn'];

export const HIT_CSV_HEADERS = [
  'at',
  'call_type',
  'status',
  'ok',
  'msisdn',
  'campaign_id',
  'click_id',
  'rcid',
  'visit_id',
  'http',
  'url',
  'reason',
  'unmatched',
];

export const HIT_COMPACT_CSV_HEADERS = ['at', 'call_type', 'status', 'msisdn'];

export const NUMBER_CSV_COLUMN_LABELS = {
  msisdn: 'Phone Number (MSISDN)',
  queued: 'Conversion Created?',
  queued_at: 'Conversion Created Time',
  status: 'Conversion Status',
  billing_received: 'Operator Callback Received?',
  operator_status: 'Operator Callback Status',
  billing_received_at: 'Operator Callback Time',
  charge_amount: 'Charge Amount',
  charge_status: 'Charge Status',
  delayed_checksub: '30m Check',
  vendor_fired: 'Sent to Vendor?',
  vendor_fire_status: 'Vendor Delivery Status',
  vendor_fired_at: 'Sent to Vendor Time',
  vendor_http: 'Vendor HTTP Code',
  vendor_name: 'Vendor Name',
  vendor_code: 'Vendor Code',
  vendor: 'Vendor Name',
  campaign: 'Campaign Name',
  click_id: 'Vendor Click ID',
  rcid: 'Reference ID (RCID)',
  campid: 'Vendor Campaign ID',
  tracking_campid: 'Internal Campaign ID',
  visit_id: 'Visit ID',
  postback_id: 'Conversion ID',
  outcome: 'Final Result',
  verdict: 'Result Explanation',
  cg_url: 'Fail Redirect URL (CG)',
  he_error: 'Number Detection Error',
  msisdn_received: 'Phone Number Found?',
  unmatched: 'Unmatched Callback?',
};

export const HIT_CSV_COLUMN_LABELS = {
  at: 'Event Time',
  call_type: 'Event Type',
  status: 'Event Status',
  ok: 'Succeeded?',
  msisdn: 'Phone Number (MSISDN)',
  campaign_id: 'Campaign ID',
  click_id: 'Vendor Click ID',
  rcid: 'Reference ID (RCID)',
  visit_id: 'Visit ID',
  http: 'HTTP Code',
  url: 'Request URL',
  reason: 'Reason / Note',
  unmatched: 'Unmatched Callback?',
};

const NUMBER_CSV_COLUMN_GETTERS = {
  msisdn: (n) => n.msisdn,
  queued: (n) => (n.queued ? 'YES' : 'NO'),
  queued_at: (n, tz) => formatInZone(n.queuedAt, tz),
  status: (n) => n.status || '',
  billing_received: (n) => (n.billingReceived ? 'YES' : 'NO'),
  operator_status: (n) => n.operatorStatus || '',
  billing_received_at: (n, tz) => formatInZone(n.billingReceivedAt, tz),
  charge_amount: (n) => n.chargeAmount ?? '',
  charge_status: (n) => n.chargeStatus ?? '',
  delayed_checksub: (n) =>
    formatDelayedChecksubValue(n.delayedChecksubStatus, n.delayedChecksubOutcome),
  vendor_fired: (n) => (n.vendorFired ? 'YES' : 'NO'),
  vendor_fire_status: (n) => n.vendorFireStatus || '',
  vendor_fired_at: (n, tz) => formatInZone(n.vendorFiredAt, tz),
  vendor_http: (n) => n.vendorHttp ?? '',
  vendor_name: (n) => n.vendorName || '',
  vendor_code: (n) => n.vendorCode || '',
  campaign: (n) => n.campaignName || '',
  click_id: (n) => n.clickId || '',
  rcid: (n) => n.rcid || '',
  campid: (n) => n.campid || '',
  tracking_campid: (n) => n.trackingCampid || '',
  visit_id: (n) => n.visitId ?? '',
  postback_id: (n) => n.postbackId ?? '',
  outcome: (n) => n.outcome || '',
  verdict: (n) => n.outcomeLabel || '',
  cg_url: (n) => n.cgUrl || '',
  he_error: (n) => n.heError || '',
  msisdn_received: (n) => (n.msisdnReceived ? 'YES' : 'NO'),
  unmatched: (n) => (n.unmatched ? 'YES' : 'NO'),
};

const HIT_CSV_COLUMN_GETTERS = {
  at: (hit, tz) => formatInZone(hit.at, tz),
  call_type: (hit) => hit.callType || '',
  status: (hit) => hit.statusLabel || '',
  ok: (hit) => (hit.ok ? 'YES' : 'NO'),
  msisdn: (hit) => hit.msisdn || '',
  campaign_id: (hit) => hit.campaignId ?? '',
  click_id: (hit) => hit.clickId || '',
  rcid: (hit) => hit.rcid || '',
  visit_id: (hit) => hit.visitId ?? '',
  http: (hit) => hit.http ?? '',
  url: (hit) => hit.url || '',
  reason: (hit) => hit.reason || '',
  unmatched: (hit) => (hit.unmatched ? 'YES' : 'NO'),
};

function csvCell(value) {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function textValue(value) {
  return value == null || value === '' ? '—' : String(value);
}

export function availableColumnsForRowMode(rowMode) {
  if (rowMode === 'msisdn') return NUMBERS_CSV_HEADERS;
  if (rowMode === 'hits') return HIT_CSV_HEADERS;
  return DAY_REPORT_CSV_HEADERS;
}

export function resolveSelectedColumns(rawColumns, rowMode = 'numbers') {
  if (rowMode === 'msisdn' || rawColumns == null || rawColumns === '') return null;
  const rawList = Array.isArray(rawColumns)
    ? rawColumns.flatMap((v) => String(v ?? '').split(','))
    : String(rawColumns).split(',');
  const wanted = new Set(rawList.map((v) => v.trim().toLowerCase()).filter(Boolean));
  if (!wanted.size) return null;
  const allowed = availableColumnsForRowMode(rowMode);
  const selected = allowed.filter((col) => wanted.has(col));
  return selected.length ? selected : null;
}

export function timestampInRange(value, from, to) {
  if (!value || !from || !to) return false;
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return false;
  return t >= new Date(from).getTime() && t <= new Date(to).getTime();
}

export function numbersOnlyExport(options = {}) {
  return options.rowMode === 'msisdn' || options.columnMode === 'numbers';
}

export function csvHeadersForExport(options = {}) {
  if (numbersOnlyExport(options)) return NUMBERS_CSV_HEADERS;
  const selected = resolveSelectedColumns(options.columns, options.rowMode);
  if (selected) return selected;
  if (options.rowMode === 'hits') {
    return options.columnMode === 'compact' ? HIT_COMPACT_CSV_HEADERS : HIT_CSV_HEADERS;
  }
  if (options.columnMode === 'compact') return COMPACT_CSV_HEADERS;
  return DAY_REPORT_CSV_HEADERS;
}

export function csvColumnLabel(col, rowMode = 'numbers') {
  if (rowMode === 'hits') return HIT_CSV_COLUMN_LABELS[col] || col;
  return NUMBER_CSV_COLUMN_LABELS[col] || col;
}

export function csvHeaderLabelsForExport(options = {}) {
  return csvHeadersForExport(options).map((col) => csvColumnLabel(col, options.rowMode));
}

export function formatCsvHeaderRow(options = {}) {
  return csvHeaderLabelsForExport(options).map(csvCell).join(',');
}

export function formatCompactCsvRow(n, timezone) {
  const tz = normalizeTimezone(timezone || DEFAULT_TIMEZONE);
  return [
    n.msisdn,
    n.status || '',
    n.campaignName || '',
    n.vendorName || '',
    formatInZone(n.queuedAt, tz),
    formatInZone(n.billingReceivedAt, tz),
    formatInZone(n.vendorFiredAt, tz),
  ]
    .map(csvCell)
    .join(',');
}

export function formatHitCsvRow(hit, options = {}, timezone) {
  const tz = normalizeTimezone(timezone || DEFAULT_TIMEZONE);
  const selected = resolveSelectedColumns(options.columns, 'hits');
  if (selected) {
    return selected.map((col) => csvCell(HIT_CSV_COLUMN_GETTERS[col](hit, tz))).join(',');
  }
  if (options.columnMode === 'compact') {
    return [formatInZone(hit.at, tz), hit.callType || '', hit.statusLabel || '', hit.msisdn || '']
      .map(csvCell)
      .join(',');
  }
  return HIT_CSV_HEADERS.map((col) => csvCell(HIT_CSV_COLUMN_GETTERS[col](hit, tz))).join(',');
}

export function formatNumberCsvRow(n, options = {}, timezone) {
  if (numbersOnlyExport(options)) return csvCell(digitsMsisdn(n.msisdn) || n.msisdn || '');
  const selected = resolveSelectedColumns(options.columns, 'numbers');
  if (selected) {
    const tz = normalizeTimezone(timezone || DEFAULT_TIMEZONE);
    return selected.map((col) => csvCell(NUMBER_CSV_COLUMN_GETTERS[col](n, tz))).join(',');
  }
  if (options.columnMode === 'compact') return formatCompactCsvRow(n, timezone);
  return formatDayReportCsvRow(n, timezone);
}

export function uniqueMsisdns(rows = []) {
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const digits = digitsMsisdn(row?.msisdn || row);
    if (!digits || seen.has(digits)) continue;
    seen.add(digits);
    out.push(digits);
  }
  return out;
}

export function conversionKeys(numbers = []) {
  const msisdns = new Set();
  const visitIds = new Set();
  for (const n of numbers) {
    const digits = digitsMsisdn(n.msisdn);
    if (digits) msisdns.add(digits);
    if (n.visitId) visitIds.add(Number(n.visitId));
  }
  return { msisdns, visitIds };
}

export function hitMatchesKeys(hit, keys) {
  const digits = digitsMsisdn(hit?.msisdn);
  if (digits && keys.msisdns.has(digits)) return true;
  if (hit?.visitId && keys.visitIds.has(Number(hit.visitId))) return true;
  return false;
}

export function filterNumbersForExport(numbers = [], exportType, from, to, hits = []) {
  if (exportType === 'conversions') {
    return numbers.filter(
      (n) => n.postbackId && timestampInRange(n.queuedAt, from, to),
    );
  }
  if (exportType === 'callbacks') {
    const keys = conversionKeys(
      hits.map((h) => ({ msisdn: h.msisdn, visitId: h.visitId })),
    );
    return numbers.filter((n) => hitMatchesKeys(n, keys) || n.unmatched);
  }
  return numbers;
}

export function filterHitsForExport(hits = [], exportType, numbers = []) {
  if (exportType !== 'conversions') return hits;
  const keys = conversionKeys(numbers);
  return hits.filter((hit) => hitMatchesKeys(hit, keys));
}

export function formatExportCsv(report, options = {}, timezone) {
  const tz = normalizeTimezone(timezone || report.timezone || DEFAULT_TIMEZONE);
  const rows = [formatCsvHeaderRow(options)];
  if (options.rowMode === 'hits') {
    const hits = report.hits || [];
    if (numbersOnlyExport(options)) {
      for (const msisdn of uniqueMsisdns(hits)) rows.push(csvCell(msisdn));
    } else {
      for (const hit of hits) rows.push(formatHitCsvRow(hit, options, tz));
    }
  } else if (numbersOnlyExport(options)) {
    for (const msisdn of uniqueMsisdns(report.numbers || [])) rows.push(csvCell(msisdn));
  } else {
    for (const n of report.numbers || []) {
      rows.push(formatNumberCsvRow(n, options, tz));
    }
  }
  return `\uFEFF${rows.join('\n')}\n`;
}

export function postbackMatchesPageFilters(row, query = {}, parsed = {}) {
  if (!row) return false;
  const statuses = String(query.status || '')
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (statuses.length && !statuses.includes(String(row.status || '').toLowerCase())) {
    return false;
  }
  const operatorStatus = String(query.operatorStatus || '').trim().toLowerCase();
  if (operatorStatus && String(row.operatorStatus || '').toLowerCase() !== operatorStatus) {
    return false;
  }
  const campid = String(query.campid || '').trim().toLowerCase();
  if (campid) {
    const hay = `${row.campid || ''} ${row.trackingCampid || ''}`.toLowerCase();
    if (!hay.includes(campid)) return false;
  }
  const tokens = String(query.checksubStatus || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  if (tokens.length) {
    const outcome = String(row.delayedChecksubOutcome || '').toLowerCase();
    const job = String(row.delayedChecksubStatus || '').toLowerCase();
    const ok = tokens.some((token) => {
      const raw = token.toLowerCase();
      if (raw === 'outcome:__none__' || raw === 'none') return !outcome;
      if (raw.startsWith('job:')) return job === raw.slice(4).trim();
      const wanted = raw.startsWith('outcome:') ? raw.slice(8).trim() : raw;
      return outcome === wanted;
    });
    if (!ok) return false;
  }
  if (parsed.campaignId && Number(row.campaignId) !== Number(parsed.campaignId)) {
    return false;
  }
  if (parsed.vendorId && Number(row.vendorId) !== Number(parsed.vendorId)) {
    return false;
  }
  return true;
}

export function formatExportText(report, options = {}, timezone) {
  const tz = normalizeTimezone(timezone || report.timezone || DEFAULT_TIMEZONE);
  const selectedColumns = numbersOnlyExport(options)
    ? null
    : resolveSelectedColumns(options.columns, options.rowMode);
  const isFullColumns =
    options.columnMode === 'full' &&
    (!selectedColumns ||
      selectedColumns.length === availableColumnsForRowMode(options.rowMode).length);
  if (
    options.rowMode === 'numbers' &&
    isFullColumns &&
    options.exportType === 'full'
  ) {
    return formatDayReportText(report, tz);
  }

  const lines = [];
  const bar = '='.repeat(80);
  const columnsSummary = selectedColumns
    ? selectedColumns.map((col) => csvColumnLabel(col, options.rowMode)).join(', ')
    : options.columnMode || 'full';
  lines.push(bar);
  lines.push('WAP MANAGER — POSTBACK EXPORT');
  lines.push(`Date: ${report.date || ''}   timezone: ${tz}`);
  if (report.from && report.to && report.from !== report.to) {
    lines.push(`Range: ${report.from} → ${report.to}`);
  }
  lines.push(
    `Type: ${options.exportType || 'full'}   rows: ${options.rowMode || 'numbers'}   columns: ${columnsSummary}`,
  );
  lines.push(bar);
  lines.push('');

  if (numbersOnlyExport(options)) {
    const source = options.rowMode === 'hits' ? report.hits || [] : report.numbers || [];
    const msisdns = uniqueMsisdns(source);
    lines.push(`Numbers: ${msisdns.length}`);
    lines.push('');
    for (const msisdn of msisdns) lines.push(msisdn);
    return `${lines.join('\n')}\n`;
  }

  if (options.rowMode === 'hits') {
    const hits = report.hits || [];
    lines.push(`Hits: ${hits.length}`);
    lines.push('');
    for (const hit of hits) {
      if (selectedColumns) {
        lines.push(
          selectedColumns
            .map(
              (col) =>
                `${csvColumnLabel(col, 'hits')}=${textValue(HIT_CSV_COLUMN_GETTERS[col](hit, tz))}`,
            )
            .join('  '),
        );
      } else {
        lines.push(formatHitLogLine(hit, tz));
      }
    }
    if (!hits.length) lines.push('No callback / vendor-fire hits for this export.');
    return `${lines.join('\n')}\n`;
  }

  const numbers = report.numbers || [];
  lines.push(`Numbers: ${numbers.length}`);
  lines.push('');
  for (const n of numbers) {
    if (selectedColumns) {
      lines.push(
        selectedColumns
          .map(
            (col) =>
              `${csvColumnLabel(col, 'numbers')}=${textValue(NUMBER_CSV_COLUMN_GETTERS[col](n, tz))}`,
          )
          .join('  '),
      );
    } else if (options.columnMode === 'compact') {
      lines.push(
        [
          n.msisdn || '—',
          n.status || '—',
          n.campaignName || '—',
          n.vendorName || '—',
          formatInZone(n.queuedAt, tz) || '—',
          formatInZone(n.billingReceivedAt, tz) || '—',
          formatInZone(n.vendorFiredAt, tz) || '—',
        ].join('  '),
      );
    } else {
      lines.push(
        `${n.msisdn || '—'}  queued=${formatInZone(n.queuedAt, tz) || '—'}  status=${n.status || '—'}  outcome=${n.outcome || '—'}`,
      );
    }
  }
  if (!numbers.length) lines.push('No rows for this export.');
  return `${lines.join('\n')}\n`;
}
