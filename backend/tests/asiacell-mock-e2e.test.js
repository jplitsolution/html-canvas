import test from 'node:test';
import assert from 'node:assert/strict';
import { createDummyAsiacellHandlers } from '../src/modules/test/dummy-asiacell.js';

const mockRes = () => {
  const out = { statusCode: 200, body: null };
  return {
    status(code) {
      out.statusCode = code;
      return this;
    },
    json(data) {
      out.body = data;
      return out;
    },
    _out: out,
  };
};

test('Full local mock E2E flow: Get JS -> Send PIN (raw ID) -> Wrong PIN -> Valid PIN -> /info Active', async () => {
  const handlers = createDummyAsiacellHandlers();

  // 1. Get JS
  const jsRes = mockRes();
  await handlers.getJs({ headers: { 'x-forwarded-for': '192.0.2.10' } }, jsRes);
  assert.equal(jsRes._out.statusCode, 200);
  assert.equal(jsRes._out.body.success, true);
  assert.ok(jsRes._out.body.antiFrauduniqId.startsWith(' '));

  const { trackerRequestId, antiFrauduniqId } = jsRes._out.body;

  // 2. Trimmed antiFrauduniqId must fail (binary comparison check)
  const trimmedRes = mockRes();
  await handlers.sendPin(
    {
      body: {
        msisdn: '9647700000000',
        trackerRequestId,
        antiFrauduniqId: antiFrauduniqId.trim(),
      },
    },
    trimmedRes,
  );
  assert.equal(trimmedRes._out.statusCode, 400);
  assert.equal(trimmedRes._out.body.error, 'INVALID_ANTIFRAUD_SESSION');

  // 3. Exact antiFrauduniqId succeeds
  const sendRes = mockRes();
  await handlers.sendPin(
    {
      body: {
        msisdn: '9647700000000',
        trackerRequestId,
        antiFrauduniqId,
      },
    },
    sendRes,
  );
  assert.equal(sendRes._out.statusCode, 200);
  assert.equal(sendRes._out.body.success, true);
  const { pinRequestId } = sendRes._out.body;
  assert.ok(pinRequestId);

  // 4. Reusing tracker returns 409 ANTIFRAUD_SESSION_ALREADY_USED
  const reuseRes = mockRes();
  await handlers.sendPin(
    {
      body: {
        msisdn: '9647700000000',
        trackerRequestId,
        antiFrauduniqId,
      },
    },
    reuseRes,
  );
  assert.equal(reuseRes._out.statusCode, 409);
  assert.equal(reuseRes._out.body.error, 'ANTIFRAUD_SESSION_ALREADY_USED');

  // 5. Wrong PIN returns HTTP 200 success=false (retryable)
  const wrongPinRes = mockRes();
  await handlers.verifyPin(
    { body: { msisdn: '9647700000000', pin: '9999', pinRequestId } },
    wrongPinRes,
  );
  assert.equal(wrongPinRes._out.statusCode, 200);
  assert.equal(wrongPinRes._out.body.success, false);

  // 6. Valid PIN (1234) succeeds
  const okPinRes = mockRes();
  await handlers.verifyPin(
    { body: { msisdn: '9647700000000', pin: '1234', pinRequestId } },
    okPinRes,
  );
  assert.equal(okPinRes._out.statusCode, 200);
  assert.equal(okPinRes._out.body.success, true);

  // 7. Live /info now returns Active
  const infoRes = mockRes();
  await handlers.getSubscriberInfo(
    { params: { msisdn: '9647700000000' }, query: { serviceId: '13237' } },
    infoRes,
  );
  assert.equal(infoRes._out.statusCode, 200);
  assert.equal(infoRes._out.body.status, 'Active');
});
