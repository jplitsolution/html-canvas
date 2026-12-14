export const DEFAULT_SEND_PIN_BODY = JSON.stringify(
  {
    msisdn: '{{msisdn}}',
    trackerRequestId: '{{trackerRequestId}}',
    antiFrauduniqId: '{{antiFrauduniqId}}',
  },
  null,
  2,
);

export const DEFAULT_VERIFY_PIN_BODY = JSON.stringify(
  {
    msisdn: '{{msisdn}}',
    pin: '{{pin}}',
    pinRequestId: '{{pinRequestId}}',
  },
  null,
  2,
);

export const DEFAULT_ASIACELL_BEECELL_CONFIG = {
  baseUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell',
  serviceId: '13237',
  jsMethod: 'GET',
  jsPath: '/api/v1/otp/js',
  sendPinMethod: 'POST',
  sendPinPath: '/api/v1/otp/send-pin',
  sendPinBody: DEFAULT_SEND_PIN_BODY,
  verifyPinMethod: 'POST',
  verifyPinPath: '/api/v1/otp/verify-pin',
  verifyPinBody: DEFAULT_VERIFY_PIN_BODY,
  infoMethod: 'GET',
  infoPath: '/api/v1/subscribers/{msisdn}/info?serviceId=13237',
  successKey: 'success',
  successValue: 'true',
  timeoutMs: 20000,
  pollIntervalMs: 2500,
  pollTimeoutMs: 30000,
};

const normMethod = (val, fallback) => {
  const m = String(val || fallback).trim().toUpperCase();
  return m === 'GET' || m === 'POST' ? m : fallback;
};

export function parseAsiacellBeecellConfig(raw) {
  if (!raw) return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
    }
    return {
      ...DEFAULT_ASIACELL_BEECELL_CONFIG,
      baseUrl: String(
        parsed.baseUrl || DEFAULT_ASIACELL_BEECELL_CONFIG.baseUrl,
      ).trim(),
      serviceId: String(
        parsed.serviceId || DEFAULT_ASIACELL_BEECELL_CONFIG.serviceId,
      ).trim(),
      jsMethod: normMethod(parsed.jsMethod, DEFAULT_ASIACELL_BEECELL_CONFIG.jsMethod),
      jsPath: String(
        parsed.jsPath || DEFAULT_ASIACELL_BEECELL_CONFIG.jsPath,
      ).trim(),
      sendPinMethod: normMethod(
        parsed.sendPinMethod,
        DEFAULT_ASIACELL_BEECELL_CONFIG.sendPinMethod,
      ),
      sendPinPath: String(
        parsed.sendPinPath || DEFAULT_ASIACELL_BEECELL_CONFIG.sendPinPath,
      ).trim(),
      sendPinBody:
        typeof parsed.sendPinBody === 'string' && parsed.sendPinBody.trim()
          ? parsed.sendPinBody
          : DEFAULT_ASIACELL_BEECELL_CONFIG.sendPinBody,
      verifyPinMethod: normMethod(
        parsed.verifyPinMethod,
        DEFAULT_ASIACELL_BEECELL_CONFIG.verifyPinMethod,
      ),
      verifyPinPath: String(
        parsed.verifyPinPath || DEFAULT_ASIACELL_BEECELL_CONFIG.verifyPinPath,
      ).trim(),
      verifyPinBody:
        typeof parsed.verifyPinBody === 'string' && parsed.verifyPinBody.trim()
          ? parsed.verifyPinBody
          : DEFAULT_ASIACELL_BEECELL_CONFIG.verifyPinBody,
      infoMethod: normMethod(
        parsed.infoMethod,
        DEFAULT_ASIACELL_BEECELL_CONFIG.infoMethod,
      ),
      infoPath: String(
        parsed.infoPath || DEFAULT_ASIACELL_BEECELL_CONFIG.infoPath,
      ).trim(),
      successKey: String(
        parsed.successKey ?? DEFAULT_ASIACELL_BEECELL_CONFIG.successKey,
      ).trim(),
      successValue: String(
        parsed.successValue ?? DEFAULT_ASIACELL_BEECELL_CONFIG.successValue,
      ).trim(),
      timeoutMs: Math.max(
        15000,
        Number(parsed.timeoutMs) || DEFAULT_ASIACELL_BEECELL_CONFIG.timeoutMs,
      ),
      pollIntervalMs: Math.max(
        1000,
        Number(parsed.pollIntervalMs) ||
          DEFAULT_ASIACELL_BEECELL_CONFIG.pollIntervalMs,
      ),
      pollTimeoutMs: Math.max(
        5000,
        Number(parsed.pollTimeoutMs) ||
          DEFAULT_ASIACELL_BEECELL_CONFIG.pollTimeoutMs,
      ),
    };
  } catch {
    return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
  }
}
