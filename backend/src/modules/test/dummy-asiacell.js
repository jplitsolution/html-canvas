import { randomUUID } from 'node:crypto';

export function createMemoryCache() {
  const store = new Map();
  return {
    get: async (k) => {
      const entry = store.get(k);
      if (!entry) return null;
      if (entry.expiresAt && Date.now() > entry.expiresAt) {
        store.delete(k);
        return null;
      }
      return entry.value;
    },
    set: async (k, v, ttlSec = 600) => {
      store.set(k, {
        value: v,
        expiresAt: ttlSec ? Date.now() + ttlSec * 1000 : null,
      });
    },
  };
}

export function createDummyAsiacellHandlers({
  cache = createMemoryCache(),
  validPin = '1234',
  maxAttempts = 5,
} = {}) {
  const getService = (_req, res) => {
    return res.json({
      id: 1,
      sid: 13237,
      name: 'Wellness360',
      shortCode: '2362',
      subscribeCommand: '1',
      unsubscribeCommand: '0',
      price: 300.0,
      currency: 'IQD',
      billingPeriod: 'DAILY',
      operatorId: 1,
      callbackUrl: 'http://localhost:3000/api/flow/callback',
      active: true,
    });
  };

  const getJs = async (req, res) => {
    const trackerRequestId = randomUUID();
    const trackerCode = `A${randomUUID().replace(/-/g, '').slice(0, 11)}`;
    // Deliberate leading space to verify Node & Frontend preserve raw ID
    const antiFrauduniqId = ` ssk_mock_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const clientIp =
      String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
      req.ip ||
      '127.0.0.1';

    await cache.set(
      `dummy:asiacell:tracker:${trackerRequestId}`,
      {
        trackerRequestId,
        trackerCode,
        antiFrauduniqId,
        clientIp,
        used: false,
        createdAt: Date.now(),
      },
      600,
    );

    return res.json({
      success: true,
      trackerCode,
      trackerRequestId,
      antiFrauduniqId,
      script:
        'window.__asiacellMockJsExecuted = true; console.log("[Mock Beecell Anti-Fraud JS] executed");',
    });
  };

  const sendPin = async (req, res) => {
    const { msisdn, trackerRequestId, antiFrauduniqId } = req.body || {};
    if (!msisdn || !trackerRequestId || antiFrauduniqId === undefined || antiFrauduniqId === '') {
      return res.status(400).json({
        error: 'VALIDATION_FAILED',
        message: 'msisdn, trackerRequestId and antiFrauduniqId must not be blank',
      });
    }

    const tracker = await cache.get(`dummy:asiacell:tracker:${trackerRequestId}`);
    if (!tracker || tracker.antiFrauduniqId !== antiFrauduniqId) {
      return res.status(400).json({
        error: tracker ? 'INVALID_ANTIFRAUD_SESSION' : 'JS_TRACKER_NOT_FOUND',
        message: tracker
          ? 'The Anti-Fraud session does not match this tracker'
          : 'Please reload the subscription page and try again',
      });
    }

    if (tracker.used) {
      return res.status(409).json({
        error: 'ANTIFRAUD_SESSION_ALREADY_USED',
        message: 'This Anti-Fraud session has already been used',
      });
    }

    tracker.used = true;
    await cache.set(`dummy:asiacell:tracker:${trackerRequestId}`, tracker, 600);

    const pinRequestId = randomUUID();
    await cache.set(
      `dummy:asiacell:pin:${pinRequestId}`,
      {
        pinRequestId,
        msisdn: String(msisdn).trim(),
        trackerCode: tracker.trackerCode,
        attempts: 0,
        state: 'SENT',
      },
      600,
    );

    return res.json({
      success: true,
      message: 'OTP sent successfully',
      pinRequestId,
      script: null,
    });
  };

  const verifyPin = async (req, res) => {
    const { msisdn, pin, pinRequestId } = req.body || {};
    if (!msisdn || !pin || !pinRequestId) {
      return res.status(400).json({
        error: 'VALIDATION_FAILED',
        message: 'msisdn, pin and pinRequestId must not be blank',
      });
    }

    const record = await cache.get(`dummy:asiacell:pin:${pinRequestId}`);
    if (
      !record ||
      record.state !== 'SENT' ||
      record.msisdn !== String(msisdn).trim()
    ) {
      return res.status(404).json({
        error: 'PIN_REQUEST_NOT_FOUND',
        message: 'No pending PIN request found for this reference',
      });
    }

    if (record.attempts >= maxAttempts) {
      return res.status(429).json({
        error: 'TOO_MANY_ATTEMPTS',
        message: 'Too many verification attempts; request a new PIN',
      });
    }

    record.attempts += 1;
    if (String(pin).trim() !== validPin) {
      await cache.set(`dummy:asiacell:pin:${pinRequestId}`, record, 600);
      return res.json({
        success: false,
        message: 'Invalid OTP',
      });
    }

    record.state = 'VERIFIED';
    await cache.set(`dummy:asiacell:pin:${pinRequestId}`, record, 600);
    await cache.set(
      `dummy:asiacell:sub:${record.msisdn}`,
      { msisdn: record.msisdn, status: 'Active' },
      3600,
    );

    return res.json({
      success: true,
      message: 'OTP verified successfully',
    });
  };

  const getSubscriberInfo = async (req, res) => {
    const msisdn = String(req.params?.msisdn || '').trim();
    const serviceId = Number(req.query?.serviceId || 0);
    if (!serviceId || serviceId <= 0) {
      return res.status(400).json({
        error: 'INVALID_SERVICE_ID',
        message: 'A valid serviceId is required',
      });
    }

    const sub = await cache.get(`dummy:asiacell:sub:${msisdn}`);
    return res.json({
      msisdn,
      status: sub?.status || 'Not Found',
    });
  };

  return {
    getService,
    getJs,
    sendPin,
    verifyPin,
    getSubscriberInfo,
  };
}
