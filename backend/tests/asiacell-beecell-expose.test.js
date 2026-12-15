import test from 'node:test';
import assert from 'node:assert/strict';
import { createAsiacellBeecellExposeService } from '../src/modules/flow/asiacell-beecell-expose.service.js';
import { Campaign } from '../src/database/entities/campaign.entity.js';
import { Vendor } from '../src/database/entities/vendor.entity.js';
import { CampaignTracking } from '../src/database/entities/campaign-tracking.entity.js';
import { ApiConfig } from '../src/database/entities/api-config.entity.js';
import { Visit } from '../src/database/entities/visit.entity.js';

const mockRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  return res;
};

const makeRepoFactory = ({
  campaign = {
    id: 10,
    userId: 1,
    active: true,
    verificationMode: 'ASIACELL_BEECELL',
    flowConfig: JSON.stringify({ entryPage: 'API_EXPOSE', nodes: [], edges: [] }),
    trackingId: 'TRK-10',
  },
  vendor = { id: 5, userId: 1, code: 'V5', apiKey: 'secret-key' },
  tracking = { id: 1, campaignId: 10, vendorId: 5, active: true, payoutPercent: 100 },
  apiConfig = {
    campaignId: 10,
    otpConfigJson: JSON.stringify({
      baseUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell',
      serviceId: 13237,
      timeoutMs: 20000,
    }),
  },
  visits = [],
} = {}) => {
  let nextVisitId = 100;
  return (entity) => {
    if (entity === Campaign) {
      return { findOne: async () => campaign };
    }
    if (entity === Vendor) {
      return { findOne: async () => vendor };
    }
    if (entity === CampaignTracking) {
      return { findOne: async () => tracking };
    }
    if (entity === ApiConfig) {
      return { findOne: async () => apiConfig };
    }
    if (entity === Visit) {
      return {
        findOne: async () => visits[visits.length - 1] || null,
        create: (data) => ({ ...data }),
        save: async (row) => {
          const saved = { id: ++nextVisitId, ...row };
          visits.push(saved);
          return saved;
        },
        update: async (where, patch) => {
          const target = visits.find((v) => v.id === where.id);
          if (target) Object.assign(target, patch);
        },
      };
    }
    throw new Error(`Unexpected repo entity: ${entity?.name}`);
  };
};

test('handleGetJs returns raw antiFrauduniqId and script for assigned vendor', async () => {
  const providerCalls = [];
  const service = createAsiacellBeecellExposeService({
    repoFactory: makeRepoFactory(),
    callLogger: { logCall: async () => {} },
    provider: {
      getJs: async (cfg, opts) => {
        providerCalls.push({ cfg, opts });
        return {
          status: 200,
          success: true,
          trackerCode: 'A00000000001',
          trackerRequestId: '11111111-1111-4111-8111-111111111111',
          antiFrauduniqId: ' ssk0123456789 ',
          script: 'console.log("af")',
          latencyMs: 12,
        };
      },
    },
  });

  const req = {
    params: { campaignId: '10', vendorId: '5' },
    headers: { 'x-forwarded-for': '203.0.113.9' },
  };
  const res = mockRes();
  await service.handleGetJs(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.antiFrauduniqId, ' ssk0123456789 ');
  assert.equal(providerCalls[0].opts.clientIp, '203.0.113.9');
});

test('handleSendPin preserves exact raw antiFrauduniqId and creates visit', async () => {
  const sendCalls = [];
  const visits = [];
  const service = createAsiacellBeecellExposeService({
    repoFactory: makeRepoFactory({ visits }),
    callLogger: { logCall: async () => {} },
    capping: {
      evaluateCapping: async () => ({ allowed: true }),
      incrementCampaignClickCount: async () => {},
    },
    provider: {
      sendPin: async (_cfg, payload) => {
        sendCalls.push(payload);
        return {
          status: 200,
          success: true,
          message: 'OTP sent successfully',
          pinRequestId: '22222222-2222-4222-8222-222222222222',
          script: null,
          latencyMs: 25,
        };
      },
    },
  });

  const req = {
    params: { campaignId: '10', vendorId: '5' },
    headers: { 'x-forwarded-for': '203.0.113.9' },
    body: {
      msisdn: '9647700000000',
      trackerRequestId: '11111111-1111-4111-8111-111111111111',
      antiFrauduniqId: ' ssk0123456789',
      click_id: 'clk-abc',
    },
  };
  const res = mockRes();
  await service.handleSendPin(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.pinRequestId, '22222222-2222-4222-8222-222222222222');
  assert.equal(sendCalls[0].antiFrauduniqId, ' ssk0123456789');
  assert.equal(visits.length, 1);
  assert.equal(visits[0].clickId, 'clk-abc');
});

test('handleVerifyPin queues expose postback and increments conversion count on success', async () => {
  const queued = [];
  const logs = [];
  let convIncremented = false;
  const visits = [{ id: 101, campaignId: 10, vendorId: 5, phone: '9647700000000', clickId: 'clk-abc' }];

  const service = createAsiacellBeecellExposeService({
    repoFactory: makeRepoFactory({ visits }),
    callLogger: {
      logCall: async (row) => {
        logs.push(row);
      },
    },
    capping: {
      incrementCampaignConversionCount: async () => {
        convIncremented = true;
      },
    },
    approvalResolver: async () => ({ held: false, payoutPercent: 100, seq: 1 }),
    postbackQueuer: async (arg) => {
      queued.push(arg);
      return { id: 99 };
    },
    provider: {
      verifyPin: async () => ({
        status: 200,
        success: true,
        message: 'OTP verified successfully',
        latencyMs: 30,
        requestUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell/api/v1/otp/verify-pin',
        requestMethod: 'POST',
        requestBody: { msisdn: '9647700000000', pin: '1234', pinRequestId: '22222222-2222-4222-8222-222222222222' },
        data: { success: true, message: 'OTP verified successfully' },
      }),
    },
  });

  const req = {
    params: { campaignId: '10', vendorId: '5' },
    headers: {},
    body: {
      msisdn: '9647700000000',
      pin: '1234',
      pinRequestId: '22222222-2222-4222-8222-222222222222',
    },
  };
  const res = mockRes();
  await service.handleVerifyPin(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].visitId, 101);
  assert.equal(queued[0].held, false);
  assert.equal(convIncremented, true);
  const operatorLog = logs.find((row) => row.callType === 'asiacell_verify_pin');
  const inboundLog = logs.find((row) => row.callType === 'asiacell_expose_verify_in');
  assert.ok(operatorLog, 'operator verify log was written');
  assert.equal(operatorLog.requestUrl, 'https://bilunipal.tickhighs.com/beecell-asiacell/api/v1/otp/verify-pin');
  assert.equal(operatorLog.requestBody.pin, '1234');
  assert.equal(operatorLog.responseBody.message, 'OTP verified successfully');
  assert.equal(operatorLog.success, true);
  assert.ok(inboundLog, 'inbound verify log was written');
});

test('handleInfo confirms active subscriber via processOperatorCallback', async () => {
  const callbacks = [];
  const logs = [];
  const visits = [{ id: 101, campaignId: 10, vendorId: 5, phone: '9647700000000' }];

  const service = createAsiacellBeecellExposeService({
    repoFactory: makeRepoFactory({ visits }),
    callLogger: {
      logCall: async (row) => {
        logs.push(row);
      },
    },
    redis: { setNx: async () => true },
    postback: {
      processOperatorCallback: async (arg) => {
        callbacks.push(arg);
      },
    },
    provider: {
      getSubscriberInfo: async () => ({
        status: 200,
        success: true,
        msisdn: '9647700000000',
        subscriberStatus: 'Active',
        isActive: true,
        requestUrl:
          'https://bilunipal.tickhighs.com/beecell-asiacell/api/v1/subscribers/9647700000000/info',
        requestBody: { msisdn: '9647700000000', serviceId: 13237 },
        data: { msisdn: '9647700000000', status: 'Active' },
        latencyMs: 18,
      }),
    },
  });

  const req = {
    params: { campaignId: '10', vendorId: '5' },
    headers: {},
    originalUrl: '/api/flow/asiacell/10/5/checksub?msisdn=9647700000000',
    query: { msisdn: '9647700000000' },
  };
  const res = mockRes();
  await service.handleInfo(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'Active');
  assert.equal(res.body.isActive, true);
  assert.equal(callbacks.length, 1);
  assert.equal(callbacks[0].visitId, 101);
  const operatorLog = logs.find(
    (row) => row.callType === 'checksub' && String(row.requestUrl || '').includes('/subscribers/'),
  );
  assert.ok(operatorLog, 'operator checksub log was written');
  assert.equal(operatorLog.responseBody.status, 'Active');
  assert.equal(operatorLog.success, true);
});

test('rejects campaign when flow is not API_EXPOSE', async () => {
  const service = createAsiacellBeecellExposeService({
    repoFactory: makeRepoFactory({
      campaign: {
        id: 10,
        userId: 1,
        active: true,
        verificationMode: 'ASIACELL_BEECELL',
        flowConfig: JSON.stringify({ entryPage: 'HOME', nodes: [], edges: [] }),
      },
    }),
  });

  const req = { params: { campaignId: '10', vendorId: '5' }, headers: {} };
  const res = mockRes();
  await service.handleGetJs(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, 'ASIACELL_EXPOSE_REQUIRED');
});
