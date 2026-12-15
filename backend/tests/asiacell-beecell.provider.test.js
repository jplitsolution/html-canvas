import test from 'node:test';
import assert from 'node:assert/strict';
import { createAsiacellBeecellProvider } from '../src/modules/flow/asiacell-beecell.provider.js';

test('getJs trims leading/trailing spaces in antiFrauduniqId and forwards customer IP', async () => {
  let capturedReq = null;
  const mockHttp = {
    request: async (req) => {
      capturedReq = req;
      return {
        status: 200,
        data: {
          success: true,
          trackerCode: 'A00000000001',
          trackerRequestId: '11111111-1111-4111-8111-111111111111',
          antiFrauduniqId: ' ssk0123456789 ',
          script: 'console.log("ok")',
        },
      };
    },
  };

  const provider = createAsiacellBeecellProvider(mockHttp);
  const res = await provider.getJs(
    { baseUrl: 'https://example.test/beecell-asiacell/', timeoutMs: 8000 },
    { clientIp: '192.0.2.10', requestId: 'req-1' },
  );

  assert.equal(capturedReq.url, 'https://example.test/beecell-asiacell/api/v1/otp/js');
  assert.equal(capturedReq.headers['X-Forwarded-For'], '192.0.2.10');
  assert.equal(capturedReq.headers['X-Request-ID'], 'req-1');
  // Enforces minimum 15000ms timeout
  assert.equal(capturedReq.timeout, 15000);
  assert.equal(res.antiFrauduniqId, 'ssk0123456789');
  assert.equal(res.requestUrl, 'https://example.test/beecell-asiacell/api/v1/otp/js');
  assert.equal(res.requestMethod, 'GET');
  assert.deepEqual(res.requestBody, { clientIp: '192.0.2.10', requestId: 'req-1' });
});

test('sendPin trims antiFrauduniqId and handles HTTP 200 success=false', async () => {
  let capturedReq = null;
  const mockHttp = {
    request: async (req) => {
      capturedReq = req;
      return {
        status: 200,
        data: {
          success: false,
          message: 'Failed to send OTP',
          pinRequestId: null,
          script: null,
        },
      };
    },
  };

  const provider = createAsiacellBeecellProvider(mockHttp);
  const res = await provider.sendPin(
    { baseUrl: 'https://example.test/beecell-asiacell' },
    {
      msisdn: '9647700000000',
      trackerRequestId: '11111111-1111-4111-8111-111111111111',
      antiFrauduniqId: ' ssk0123456789 ',
      clientIp: '192.0.2.10',
    },
  );

  assert.equal(capturedReq.data.antiFrauduniqId, 'ssk0123456789');
  assert.equal(res.success, false);
  assert.equal(res.pinRequestId, null);
  assert.equal(res.requestUrl, 'https://example.test/beecell-asiacell/api/v1/otp/send-pin');
  assert.equal(res.requestBody.msisdn, '9647700000000');
});

test('getSubscriberInfo calls /info with external serviceId=13237 (never /status)', async () => {
  let capturedReq = null;
  const mockHttp = {
    request: async (req) => {
      capturedReq = req;
      return {
        status: 200,
        data: { msisdn: '9647700000000', status: 'Active' },
      };
    },
  };

  const provider = createAsiacellBeecellProvider(mockHttp);
  const res = await provider.getSubscriberInfo(
    { baseUrl: 'https://example.test/beecell-asiacell', serviceId: 13237 },
    { msisdn: '9647700000000' },
  );

  assert.equal(
    capturedReq.url,
    'https://example.test/beecell-asiacell/api/v1/subscribers/9647700000000/info',
  );
  assert.deepEqual(capturedReq.params, { serviceId: 13237 });
  assert.equal(res.isActive, true);
  assert.equal(res.subscriberStatus, 'Active');
});
