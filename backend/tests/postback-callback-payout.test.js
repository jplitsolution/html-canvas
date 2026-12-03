import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostbackCallback } from '../src/modules/partners/helpers/postback-callback.js';
import { ConversionPostbackStatus } from '../src/database/entities/conversion-postback.entity.js';

function makeHarness({ payoutPercent = 100, holdDecision = false, existingRow = null, visit = null } = {}) {
  const savedRows = [];
  const apiCalls = [];
  const events = [];
  const firedIds = [];
  const holdCalls = [];
  const registerCalls = [];

  const rowStore = existingRow ? { ...existingRow } : null;

  const getPostbackRepo = () => ({
    findOne: async ({ where }) => {
      if (where?.id && rowStore && rowStore.id === where.id) return rowStore;
      if (where?.msisdn && rowStore && rowStore.msisdn === where.msisdn) return rowStore;
      return null;
    },
    save: async (row) => {
      savedRows.push({ ...row });
      if (rowStore && row.id === rowStore.id) Object.assign(rowStore, row);
      return row;
    },
  });

  const getVisitRepo = () => ({
    createQueryBuilder: () => ({
      where: () => ({
        andWhere: () => ({
          orderBy: () => ({
            getOne: async () => visit,
          }),
        }),
        orderBy: () => ({
          getOne: async () => visit,
        }),
      }),
    }),
  });

  const getTrackingRepo = () => ({
    findOne: async () => ({
      campaignId: 12,
      vendorId: 5,
      payoutPercent,
      allowedCallbackStatuses: 'active,success,ok,subscribed',
    }),
  });

  const { processOperatorCallback } = createPostbackCallback({
    getPostbackRepo,
    getVisitRepo,
    getTrackingRepo,
    getVendorRepo: () => ({ findOne: async () => null }),
    getCampaignRepo: () => ({ findOne: async () => null }),
    logApiCall: async (entry) => {
      apiCalls.push(entry);
    },
    registerPending: async (input) => {
      registerCalls.push(input);
      const id = rowStore?.id || 101;
      return { success: true, id, status: input.asReceived ? ConversionPostbackStatus.RECEIVED : ConversionPostbackStatus.PENDING };
    },
    firePostback: async (id) => {
      firedIds.push(id);
      return { success: true, id, status: ConversionPostbackStatus.SENT };
    },
    appendHit: async () => {},
    logEvent: async (visitId, type, payload) => {
      events.push({ visitId, type, payload });
    },
    setVisitPhone: async () => {},
    resolveApprovalHold: async (args) => {
      holdCalls.push(args);
      const held = typeof holdDecision === 'function' ? holdDecision(args) : holdDecision;
      return {
        held,
        payoutPercent: args.payoutPercent,
        approvalStatus: held ? 'pending' : 'approved',
        seq: null,
      };
    },
  });

  return { processOperatorCallback, savedRows, apiCalls, events, firedIds, holdCalls, registerCalls };
}

test('payoutPercent = 100 fires postback without calling resolveApprovalHold', async () => {
  const h = makeHarness({
    payoutPercent: 100,
    existingRow: {
      id: 1,
      visitId: 10,
      campaignId: 12,
      vendorId: 5,
      msisdn: '254700000001',
      clickId: 'clk-1',
      status: ConversionPostbackStatus.PENDING,
    },
  });

  const res = await h.processOperatorCallback({ msisdn: '254700000001', status: 'active' });
  assert.equal(res.vendorFired, true);
  assert.deepEqual(h.firedIds, [1]);
  assert.equal(h.holdCalls.length, 0);
});

test('firePending holds postback when payoutPercent = 20 and decision is held', async () => {
  const h = makeHarness({
    payoutPercent: 20,
    holdDecision: true,
    existingRow: {
      id: 2,
      visitId: 20,
      campaignId: 12,
      vendorId: 5,
      msisdn: '254700000002',
      clickId: 'clk-2',
      status: ConversionPostbackStatus.PENDING,
    },
  });

  const res = await h.processOperatorCallback({ msisdn: '254700000002', status: 'active' });
  assert.equal(res.vendorFired, false);
  assert.equal(res.held, true);
  assert.equal(res.payoutPercent, 20);
  assert.equal(res.status, ConversionPostbackStatus.SKIPPED);
  assert.deepEqual(h.firedIds, []);
  assert.equal(h.holdCalls.length, 1);
  assert.equal(h.holdCalls[0].payoutPercent, 20);
  assert.ok(h.apiCalls.some((c) => c.statusLabel === 'SKIPPED'));
});

test('firePending fires postback when payoutPercent = 20 and decision is approved', async () => {
  const h = makeHarness({
    payoutPercent: 20,
    holdDecision: false,
    existingRow: {
      id: 3,
      visitId: 30,
      campaignId: 12,
      vendorId: 5,
      msisdn: '254700000003',
      clickId: 'clk-3',
      status: ConversionPostbackStatus.PENDING,
    },
  });

  const res = await h.processOperatorCallback({ msisdn: '254700000003', status: 'active' });
  assert.equal(res.vendorFired, true);
  assert.deepEqual(h.firedIds, [3]);
  assert.equal(h.holdCalls.length, 1);
});

test('registerAndFireFromVisit (CG direct click_id flow) holds postback when payoutPercent = 20', async () => {
  const h = makeHarness({
    payoutPercent: 20,
    holdDecision: true,
    existingRow: {
      id: 101,
      visitId: 40,
      campaignId: 12,
      vendorId: 5,
      msisdn: '254700000004',
      clickId: 'clk-4',
      status: ConversionPostbackStatus.PENDING,
    },
    visit: {
      id: 40,
      campaignId: 12,
      vendorId: 5,
      clickId: 'clk-4',
      rcid: 'rc-4',
      phone: '254700000004',
      campid: 'v-camp',
      trackingCampid: 'K-SAF-12',
    },
  });

  const res = await h.processOperatorCallback({ click_id: 'clk-4', status: 'success' });
  assert.equal(res.vendorFired, false);
  assert.equal(res.held, true);
  assert.equal(res.status, ConversionPostbackStatus.SKIPPED);
  assert.deepEqual(h.firedIds, []);
  assert.equal(h.registerCalls[0].asReceived, false);
});

test('duplicate callback on already payout-held row does not re-fire or re-count', async () => {
  const h = makeHarness({
    payoutPercent: 20,
    holdDecision: false,
    existingRow: {
      id: 5,
      visitId: 50,
      campaignId: 12,
      vendorId: 5,
      msisdn: '254700000005',
      clickId: 'clk-5',
      status: ConversionPostbackStatus.SKIPPED,
      errorMessage: 'Payout hold — vendor cut 80%',
    },
  });

  const res = await h.processOperatorCallback({ msisdn: '254700000005', status: 'active' });
  assert.equal(res.vendorFired, false);
  assert.equal(res.held, true);
  assert.deepEqual(h.firedIds, []);
  assert.equal(h.holdCalls.length, 0);
});
