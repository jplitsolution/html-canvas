import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostbackCallback } from '../src/modules/partners/helpers/postback-callback.js';

test('INACTIVE callback returns success=true, skipped=true and does not fire vendor postback', async () => {
  let vendorFired = false;
  const processor = createPostbackCallback({
    getPostbackRepo: () => ({ find: async () => [] }),
    getVisitRepo: () => ({ findOne: async () => null }),
    logApiCall: async () => {},
    registerPending: async () => {},
    firePostback: async () => {
      vendorFired = true;
    },
    appendHit: async () => {},
    logEvent: async () => {},
    setVisitPhone: async () => {},
  });

  const res = await processor.processOperatorCallback({
    msisdn: '9647700000000',
    status: 'INACTIVE',
    idempotencyKey: 'beecell-first-callback-101',
  });

  assert.equal(res.success, true);
  assert.equal(res.skipped, true);
  assert.equal(vendorFired, false);
});

test('PARKING and UNSUBSCRIBED callbacks do not fire vendor postback', async () => {
  let vendorFired = false;
  const processor = createPostbackCallback({
    getPostbackRepo: () => ({ find: async () => [] }),
    getVisitRepo: () => ({ findOne: async () => null }),
    logApiCall: async () => {},
    registerPending: async () => {},
    firePostback: async () => {
      vendorFired = true;
    },
    appendHit: async () => {},
    logEvent: async () => {},
    setVisitPhone: async () => {},
  });

  for (const status of ['PARKING', 'UNSUBSCRIBED']) {
    const res = await processor.processOperatorCallback({
      msisdn: '9647700000000',
      status,
    });
    assert.equal(res.success, true);
    assert.equal(res.skipped, true);
  }
  assert.equal(vendorFired, false);
});
