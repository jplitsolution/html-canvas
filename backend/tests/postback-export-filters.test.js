import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExportOptions,
  parseReportQuery,
} from '../src/modules/partners/helpers/report-filters.js';
import {
  COMPACT_CSV_HEADERS,
  HIT_COMPACT_CSV_HEADERS,
  HIT_CSV_HEADERS,
  NUMBERS_CSV_HEADERS,
  csvHeaderLabelsForExport,
  csvHeadersForExport,
  filterHitsForExport,
  filterNumbersForExport,
  formatExportCsv,
  formatExportText,
  timestampInRange,
} from '../src/modules/partners/helpers/postback-export.js';
import {
  DAY_REPORT_CSV_HEADERS,
  buildNumberStory,
  formatDelayedChecksubValue,
} from '../src/modules/partners/helpers/postback-day-report.js';
import { dayReportFilename } from '../src/modules/partners/helpers/postback-day-report-file.js';

const FROM = new Date('2026-12-27T00:00:00+05:30');
const TO = new Date('2026-12-27T23:59:59.999+05:30');

const decemberConversion = {
  msisdn: '9647700000001',
  postbackId: 11,
  queuedAt: '2026-12-27T10:00:00+05:30',
  visitId: 101,
  status: 'sent',
  campaignName: 'IQ Offer',
  vendorName: 'Vendor A',
  billingReceivedAt: '2026-12-27T10:05:00+05:30',
  vendorFiredAt: '2026-12-27T10:06:00+05:30',
};

const novemberParking = {
  msisdn: '9647700009980',
  postbackId: 22,
  queuedAt: '2026-11-06T12:00:00+05:30',
  visitId: 202,
  status: 'received',
  campaignName: 'IQ Offer',
  vendorName: 'Vendor A',
  billingReceivedAt: '2026-12-27T18:00:00+05:30',
  vendorFiredAt: null,
};

const decemberHit = {
  at: '2026-12-27T18:00:00+05:30',
  callType: 'billing_callback',
  statusLabel: 'OK',
  ok: true,
  msisdn: '9647700009980',
  campaignId: 7,
  clickId: 'clk-1',
  rcid: 'rc-1',
  visitId: 202,
  http: 200,
  url: 'https://example.test/callback',
  reason: 'PARKING',
  unmatched: false,
};

const conversionHit = {
  ...decemberHit,
  msisdn: '9647700000001',
  visitId: 101,
  at: '2026-12-27T10:05:00+05:30',
  reason: 'ACT',
};

test('parser defaults: CSV conversions/numbers/full, JSON/TXT full', () => {
  assert.deepEqual(parseExportOptions({ format: 'csv' }), {
    exportType: 'conversions',
    rowMode: 'numbers',
    columnMode: 'full',
    columns: null,
  });
  assert.deepEqual(parseExportOptions({ format: 'txt' }), {
    exportType: 'full',
    rowMode: 'numbers',
    columnMode: 'full',
    columns: null,
  });
  assert.deepEqual(parseExportOptions({}), {
    exportType: 'full',
    rowMode: 'numbers',
    columnMode: 'full',
    columns: null,
  });
});

test('invalid export params fall back to defaults', () => {
  assert.deepEqual(
    parseExportOptions({
      format: 'csv',
      exportType: 'nope',
      rowMode: 'weird',
      columnMode: 'huge',
    }),
    { exportType: 'conversions', rowMode: 'numbers', columnMode: 'full', columns: null },
  );
  assert.deepEqual(
    parseExportOptions({
      format: 'csv',
      columnMode: 'custom',
      columns: 'not_a_col,also_bad',
    }),
    { exportType: 'conversions', rowMode: 'numbers', columnMode: 'full', columns: null },
  );
  const parsed = parseReportQuery({
    format: 'csv',
    exportType: 'callbacks',
    rowMode: 'msisdn',
    columnMode: 'compact',
    columns: 'msisdn,status',
  });
  assert.equal(parsed.exportType, 'callbacks');
  assert.equal(parsed.rowMode, 'msisdn');
  assert.equal(parsed.columnMode, 'numbers');
  assert.equal(parsed.columns, null);
});

test('conversions date clamp keeps only queued_at inside range', () => {
  const kept = filterNumbersForExport(
    [decemberConversion, novemberParking],
    'conversions',
    FROM,
    TO,
  );
  assert.equal(kept.length, 1);
  assert.equal(kept[0].msisdn, decemberConversion.msisdn);
  assert.equal(timestampInRange(novemberParking.queuedAt, FROM, TO), false);
  assert.equal(timestampInRange(decemberConversion.queuedAt, FROM, TO), true);
});

test('callbacks keep old MSISDNs that had a hit in range', () => {
  const kept = filterNumbersForExport(
    [decemberConversion, novemberParking],
    'callbacks',
    FROM,
    TO,
    [decemberHit],
  );
  assert.equal(kept.length, 1);
  assert.equal(kept[0].msisdn, novemberParking.msisdn);
  assert.equal(timestampInRange(kept[0].queuedAt, FROM, TO), false);
  assert.equal(timestampInRange(kept[0].billingReceivedAt, FROM, TO), true);
});

test('full export keeps conversions and later callbacks', () => {
  const kept = filterNumbersForExport(
    [decemberConversion, novemberParking],
    'full',
    FROM,
    TO,
    [decemberHit, conversionHit],
  );
  assert.equal(kept.length, 2);
});

test('conversions hits drop callbacks for numbers queued outside the range', () => {
  const hits = filterHitsForExport(
    [decemberHit, conversionHit],
    'conversions',
    [decemberConversion],
  );
  assert.equal(hits.length, 1);
  assert.equal(hits[0].msisdn, conversionHit.msisdn);
});

test('compact and numbers-only CSV headers', () => {
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'numbers', columnMode: 'compact' }),
    COMPACT_CSV_HEADERS,
  );
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'numbers', columnMode: 'full' }),
    DAY_REPORT_CSV_HEADERS,
  );
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'msisdn', columnMode: 'full' }),
    NUMBERS_CSV_HEADERS,
  );
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'numbers', columnMode: 'numbers' }),
    NUMBERS_CSV_HEADERS,
  );
});

test('hits CSV row shape and compact headers', () => {
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'hits', columnMode: 'full' }),
    HIT_CSV_HEADERS,
  );
  assert.deepEqual(
    csvHeadersForExport({ rowMode: 'hits', columnMode: 'compact' }),
    HIT_COMPACT_CSV_HEADERS,
  );
  const csv = formatExportCsv(
    { hits: [decemberHit], timezone: 'Asia/Kolkata' },
    { rowMode: 'hits', columnMode: 'full' },
    'Asia/Kolkata',
  );
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\n');
  assert.equal(lines[0], csvHeaderLabelsForExport({ rowMode: 'hits', columnMode: 'full' }).join(','));
  assert.equal(lines.length, 2);
  assert.match(lines[1], /billing_callback/);
  assert.match(lines[1], /9647700009980/);
});

test('numbers-only file has one column and unique MSISDNs', () => {
  const csv = formatExportCsv(
    {
      numbers: [decemberConversion, decemberConversion, novemberParking],
      timezone: 'Asia/Kolkata',
    },
    { rowMode: 'msisdn', columnMode: 'numbers' },
    'Asia/Kolkata',
  );
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\n');
  assert.equal(lines[0], 'Phone Number (MSISDN)');
  assert.deepEqual(lines.slice(1), ['9647700000001', '9647700009980']);
});

test('compact CSV writes only compact headers', () => {
  const csv = formatExportCsv(
    { numbers: [decemberConversion], timezone: 'Asia/Kolkata' },
    { rowMode: 'numbers', columnMode: 'compact' },
    'Asia/Kolkata',
  );
  const header = csv.replace(/^\uFEFF/, '').split('\n')[0];
  assert.equal(
    header,
    csvHeaderLabelsForExport({ rowMode: 'numbers', columnMode: 'compact' }).join(','),
  );
});

test('TXT numbers-only export lists MSISDNs', () => {
  const text = formatExportText(
    {
      date: '2026-12-27',
      from: '2026-12-27',
      to: '2026-12-27',
      numbers: [decemberConversion, novemberParking],
    },
    { exportType: 'callbacks', rowMode: 'msisdn', columnMode: 'numbers' },
    'Asia/Kolkata',
  );
  assert.match(text, /9647700000001/);
  assert.match(text, /9647700009980/);
  assert.doesNotMatch(text, /queued_at/);
});

test('filename includes range and export type', () => {
  assert.equal(
    dayReportFilename('2026-12-01', '2026-12-27', 'csv', 'conversions'),
    'postback-conversions-2026-12-01-to-2026-12-27.csv',
  );
});

test('custom columns selection filters, deduplicates, and canonicalizes headers and rows', () => {
  const parsed = parseExportOptions({
    format: 'csv',
    rowMode: 'numbers',
    columnMode: 'numbers',
    columns: 'campaign, msisdn, bogus, status, msisdn',
  });
  assert.equal(parsed.columnMode, 'custom');
  assert.deepEqual(parsed.columns, ['msisdn', 'status', 'campaign']);

  const parsedAll = parseExportOptions({
    format: 'csv',
    rowMode: 'numbers',
    columns: DAY_REPORT_CSV_HEADERS.join(','),
  });
  assert.equal(parsedAll.columnMode, 'full');
  assert.deepEqual(parsedAll.columns, DAY_REPORT_CSV_HEADERS);

  const csv = formatExportCsv(
    { numbers: [decemberConversion], timezone: 'Asia/Kolkata' },
    parsed,
    'Asia/Kolkata',
  );
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\n');
  assert.deepEqual(lines, [
    'Phone Number (MSISDN),Conversion Status,Campaign Name',
    '9647700000001,sent,IQ Offer',
  ]);

  const singleCol = parseExportOptions({
    format: 'csv',
    rowMode: 'numbers',
    columns: 'msisdn',
  });
  assert.equal(singleCol.columnMode, 'custom');
  const singleCsv = formatExportCsv(
    { numbers: [decemberConversion, decemberConversion], timezone: 'Asia/Kolkata' },
    singleCol,
    'Asia/Kolkata',
  );
  assert.deepEqual(singleCsv.replace(/^\uFEFF/, '').trim().split('\n'), [
    'Phone Number (MSISDN)',
    '9647700000001',
    '9647700000001',
  ]);
});

test('custom columns work for hits CSV and TXT exports (preserving 0 values)', () => {
  const hitParsed = parseExportOptions({
    format: 'csv',
    rowMode: 'hits',
    columns: ['reason', 'http', 'msisdn'],
  });
  assert.equal(hitParsed.columnMode, 'custom');
  assert.deepEqual(hitParsed.columns, ['msisdn', 'http', 'reason']);
  assert.deepEqual(csvHeadersForExport(hitParsed), ['msisdn', 'http', 'reason']);
  assert.deepEqual(csvHeaderLabelsForExport(hitParsed), [
    'Phone Number (MSISDN)',
    'HTTP Code',
    'Reason / Note',
  ]);

  const hitCsv = formatExportCsv(
    { hits: [{ ...decemberHit, http: 0 }], timezone: 'Asia/Kolkata' },
    hitParsed,
    'Asia/Kolkata',
  );
  assert.deepEqual(hitCsv.replace(/^\uFEFF/, '').trim().split('\n'), [
    'Phone Number (MSISDN),HTTP Code,Reason / Note',
    '9647700009980,0,PARKING',
  ]);

  const hitTxt = formatExportText(
    {
      date: '2026-12-27',
      from: '2026-12-27',
      to: '2026-12-27',
      hits: [{ ...decemberHit, http: 0 }],
    },
    hitParsed,
    'Asia/Kolkata',
  );
  assert.match(hitTxt, /columns: Phone Number \(MSISDN\), HTTP Code, Reason \/ Note/);
  assert.match(
    hitTxt,
    /Phone Number \(MSISDN\)=9647700009980\s+HTTP Code=0\s+Reason \/ Note=PARKING/,
  );

  const numTxt = formatExportText(
    {
      date: '2026-12-27',
      from: '2026-12-27',
      to: '2026-12-27',
      numbers: [{ ...decemberConversion, vendorHttp: 0 }],
    },
    {
      exportType: 'full',
      rowMode: 'numbers',
      columnMode: 'custom',
      columns: ['msisdn', 'vendor_http', 'vendor_name'],
    },
    'Asia/Kolkata',
  );
  assert.match(numTxt, /columns: Phone Number \(MSISDN\), Vendor HTTP Code, Vendor Name/);
  assert.match(
    numTxt,
    /Phone Number \(MSISDN\)=9647700000001\s+Vendor HTTP Code=0\s+Vendor Name=Vendor A/,
  );
});

test('operator status, charge amount/status, and 30m check export from postback and fallback logs', () => {
  const storyFromPostback = buildNumberStory({
    msisdn: '9647700001234',
    postback: {
      id: 99,
      msisdn: '9647700001234',
      status: 'sent',
      operatorStatus: 'active',
      chargeAmount: '1.50',
      chargeStatus: '0',
      delayedChecksubStatus: 'completed',
      delayedChecksubOutcome: 'ACTIVE',
      createdAt: '2026-12-28T10:00:00+05:30',
    },
    includeTimeline: false,
  });
  const csv = formatExportCsv(
    { numbers: [storyFromPostback], timezone: 'Asia/Kolkata' },
    {
      rowMode: 'numbers',
      columns: ['msisdn', 'operator_status', 'charge_amount', 'charge_status', 'delayed_checksub'],
    },
    'Asia/Kolkata',
  );
  assert.deepEqual(csv.replace(/^\uFEFF/, '').trim().split('\n'), [
    'Phone Number (MSISDN),Operator Callback Status,Charge Amount,Charge Status,30m Check',
    '9647700001234,active,1.50,0,ACTIVE',
  ]);

  const storyFromLog = buildNumberStory({
    msisdn: '9647700005678',
    logs: [
      {
        callType: 'billing_callback',
        createdAt: '2026-12-28T10:15:00+05:30',
        success: true,
        requestBody: JSON.stringify({
          operatorStatus: 'parking_period',
          query: { status: 'parking_period', charge_amount: '0', charge_status: '-1' },
        }),
      },
    ],
    includeTimeline: false,
  });
  assert.equal(storyFromLog.operatorStatus, 'parking_period');
  assert.equal(storyFromLog.chargeAmount, '0');
  assert.equal(storyFromLog.chargeStatus, '-1');
  assert.equal(formatDelayedChecksubValue('pending', 'PENDING'), 'pending');
  assert.equal(formatDelayedChecksubValue('completed', 'PENDING'), 'PENDING');
  assert.equal(formatDelayedChecksubValue('completed', 'PARKING'), 'PARKING');
  assert.equal(formatDelayedChecksubValue('failed', null), 'failed');
  assert.equal(formatDelayedChecksubValue(null, null), '');
});
