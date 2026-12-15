import { randomUUID } from 'node:crypto';
import axios from 'axios';

export const ASIACELL_DEFAULTS = Object.freeze({
  baseUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell',
  serviceId: 13237,
  jsMethod: 'GET',
  jsPath: '/api/v1/otp/js',
  sendPinMethod: 'POST',
  sendPinPath: '/api/v1/otp/send-pin',
  sendPinBody: '',
  verifyPinMethod: 'POST',
  verifyPinPath: '/api/v1/otp/verify-pin',
  verifyPinBody: '',
  infoMethod: 'GET',
  infoPath: '/api/v1/subscribers/{msisdn}/info',
  successKey: 'success',
  successValue: 'true',
  timeoutMs: 20000,
});

const cleanBaseUrl = (baseUrl) =>
  String(baseUrl || ASIACELL_DEFAULTS.baseUrl).trim().replace(/\/+$/, '');

const normMethod = (val, fallback) => {
  const m = String(val || fallback).trim().toUpperCase();
  return m === 'GET' || m === 'POST' ? m : fallback;
};

const renderBodyTemplate = (rawTemplate, vars, fallbackObj) => {
  if (!rawTemplate || !String(rawTemplate).trim()) {
    return fallbackObj;
  }
  try {
    const parsed =
      typeof rawTemplate === 'string' ? JSON.parse(rawTemplate) : rawTemplate;
    const replaceValue = (val) => {
      if (typeof val === 'string') {
        // Exact single-placeholder match preserves raw string (including spaces)
        const exactMatch = val.match(/^\{\{(\w+)\}\}$/);
        if (exactMatch && exactMatch[1] in vars) {
          return vars[exactMatch[1]];
        }
        return val.replace(/\{\{(\w+)\}\}/g, (_, k) =>
          k in vars ? String(vars[k]) : '',
        );
      }
      if (Array.isArray(val)) return val.map(replaceValue);
      if (val && typeof val === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(val)) {
          out[k] = replaceValue(v);
        }
        return out;
      }
      return val;
    };
    return replaceValue(parsed);
  } catch {
    return fallbackObj;
  }
};

const matchesSuccessRule = (data, config) => {
  const key = String(config?.successKey || ASIACELL_DEFAULTS.successKey).trim();
  const expected = String(
    config?.successValue ?? ASIACELL_DEFAULTS.successValue,
  ).trim();
  if (!key) return data?.success === true;
  const actual = data?.[key];
  if (actual === undefined || actual === null) return false;
  return String(actual).trim().toLowerCase() === expected.toLowerCase();
};

const resolveEndpointUrl = (baseUrl, pathOrUrl, fallbackPath, { msisdn } = {}) => {
  let raw = String(pathOrUrl || fallbackPath).trim();
  if (msisdn !== undefined) {
    raw = raw.replace(/\{msisdn\}/g, encodeURIComponent(String(msisdn || '').trim()));
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${cleanBaseUrl(baseUrl)}${normalizedPath}`;
};

const buildHeaders = ({ clientIp, requestId, hasBody = false } = {}) => {
  const headers = {
    Accept: 'application/json',
    'X-Request-ID': requestId || randomUUID(),
  };
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (clientIp) {
    headers['X-Forwarded-For'] = String(clientIp);
    headers['X-Forwarded-Proto'] = 'https';
  }
  return headers;
};

const wrapProviderError = (err, operation) => {
  const status = err?.response?.status || 502;
  const data = err?.response?.data;
  const errorCode =
    (data && typeof data === 'object' && data.error) || 'PROVIDER_UNAVAILABLE';
  const message =
    (data && typeof data === 'object' && data.message) ||
    err?.message ||
    `Asiacell Beecell ${operation} failed`;

  const wrapped = new Error(message);
  wrapped.statusCode = status;
  wrapped.code = errorCode;
  wrapped.providerStatus = status;
  wrapped.providerData = data;
  return wrapped;
};

const stampRequest = (target, { url, method, requestBody, startedAt }) => {
  target.requestUrl = url;
  target.requestMethod = method;
  target.requestBody = requestBody ?? null;
  target.latencyMs = Date.now() - startedAt;
  return target;
};

export const createAsiacellBeecellProvider = (http = axios) => {
  const timeoutFrom = (config) =>
    Math.max(15000, Number(config?.timeoutMs) || ASIACELL_DEFAULTS.timeoutMs);

  const getJs = async (config, { clientIp, requestId } = {}) => {
    const method = normMethod(config?.jsMethod, ASIACELL_DEFAULTS.jsMethod);
    const url = resolveEndpointUrl(
      config?.baseUrl,
      config?.jsPath,
      ASIACELL_DEFAULTS.jsPath,
    );
    const requestBody = { clientIp: clientIp || null, requestId: requestId || null };
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method,
        url,
        timeout: timeoutFrom(config),
        headers: buildHeaders({ clientIp, requestId }),
      });
      const data = response?.data || {};
      return stampRequest(
        {
          status: response.status,
          success: matchesSuccessRule(data, config),
          trackerCode: data.trackerCode || null,
          trackerRequestId: data.trackerRequestId || null,
          antiFrauduniqId:
            data.antiFrauduniqId !== undefined && data.antiFrauduniqId !== null
              ? String(data.antiFrauduniqId).trim()
              : null,
          script: data.script ?? null,
          data,
        },
        { url, method, requestBody, startedAt },
      );
    } catch (err) {
      throw stampRequest(wrapProviderError(err, 'getJs'), {
        url,
        method,
        requestBody,
        startedAt,
      });
    }
  };

  const sendPin = async (
    config,
    { msisdn, trackerRequestId, antiFrauduniqId, clientIp, requestId } = {},
  ) => {
    const method = normMethod(
      config?.sendPinMethod,
      ASIACELL_DEFAULTS.sendPinMethod,
    );
    const url = resolveEndpointUrl(
      config?.baseUrl,
      config?.sendPinPath,
      ASIACELL_DEFAULTS.sendPinPath,
    );
    const rawAntiFraud =
      antiFrauduniqId === undefined || antiFrauduniqId === null
        ? ''
        : String(antiFrauduniqId).trim();
    const cleanMsisdn = String(msisdn || '').trim();
    const cleanTracker = String(trackerRequestId || '').trim();
    const fallbackPayload = {
      msisdn: cleanMsisdn,
      trackerRequestId: cleanTracker,
      antiFrauduniqId: rawAntiFraud,
    };
    const payload = renderBodyTemplate(
      config?.sendPinBody,
      {
        msisdn: cleanMsisdn,
        trackerRequestId: cleanTracker,
        antiFrauduniqId: rawAntiFraud,
        serviceId: String(config?.serviceId || ASIACELL_DEFAULTS.serviceId),
      },
      fallbackPayload,
    );
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method,
        url,
        ...(method === 'GET' ? { params: payload } : { data: payload }),
        timeout: timeoutFrom(config),
        headers: buildHeaders({
          clientIp,
          requestId,
          hasBody: method !== 'GET',
        }),
      });
      const data = response?.data || {};
      return stampRequest(
        {
          status: response.status,
          success: matchesSuccessRule(data, config),
          message: data.message || '',
          pinRequestId: data.pinRequestId || null,
          script: data.script ?? null,
          data,
        },
        { url, method, requestBody: payload, startedAt },
      );
    } catch (err) {
      throw stampRequest(wrapProviderError(err, 'sendPin'), {
        url,
        method,
        requestBody: payload,
        startedAt,
      });
    }
  };

  const verifyPin = async (
    config,
    { msisdn, pin, pinRequestId, clientIp, requestId } = {},
  ) => {
    const method = normMethod(
      config?.verifyPinMethod,
      ASIACELL_DEFAULTS.verifyPinMethod,
    );
    const url = resolveEndpointUrl(
      config?.baseUrl,
      config?.verifyPinPath,
      ASIACELL_DEFAULTS.verifyPinPath,
    );
    const cleanMsisdn = String(msisdn || '').trim();
    const cleanPin = String(pin || '').trim();
    const cleanPinReq = String(pinRequestId || '').trim();
    const fallbackPayload = {
      msisdn: cleanMsisdn,
      pin: cleanPin,
      pinRequestId: cleanPinReq,
    };
    const payload = renderBodyTemplate(
      config?.verifyPinBody,
      {
        msisdn: cleanMsisdn,
        pin: cleanPin,
        pinRequestId: cleanPinReq,
        serviceId: String(config?.serviceId || ASIACELL_DEFAULTS.serviceId),
      },
      fallbackPayload,
    );
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method,
        url,
        ...(method === 'GET' ? { params: payload } : { data: payload }),
        timeout: timeoutFrom(config),
        headers: buildHeaders({
          clientIp,
          requestId,
          hasBody: method !== 'GET',
        }),
      });
      const data = response?.data || {};
      return stampRequest(
        {
          status: response.status,
          success: matchesSuccessRule(data, config),
          message: data.message || '',
          data,
        },
        { url, method, requestBody: payload, startedAt },
      );
    } catch (err) {
      throw stampRequest(wrapProviderError(err, 'verifyPin'), {
        url,
        method,
        requestBody: payload,
        startedAt,
      });
    }
  };

  const getSubscriberInfo = async (
    config,
    { msisdn, serviceId, clientIp, requestId } = {},
  ) => {
    const method = normMethod(config?.infoMethod, ASIACELL_DEFAULTS.infoMethod);
    const url = resolveEndpointUrl(
      config?.baseUrl,
      config?.infoPath,
      ASIACELL_DEFAULTS.infoPath,
      { msisdn },
    );
    const sid = Number(serviceId || config?.serviceId || ASIACELL_DEFAULTS.serviceId);
    const hasServiceIdInUrl = /[?&]serviceId=/i.test(url);
    const requestBody = {
      msisdn: String(msisdn || '').trim(),
      serviceId: sid,
      requestId: requestId || null,
    };
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method,
        url,
        ...(method === 'GET'
          ? hasServiceIdInUrl
            ? {}
            : { params: { serviceId: sid } }
          : { data: { serviceId: sid, msisdn: String(msisdn || '').trim() } }),
        timeout: timeoutFrom(config),
        headers: buildHeaders({
          clientIp,
          requestId,
          hasBody: method !== 'GET',
        }),
      });
      const data = response?.data || {};
      return stampRequest(
        {
          status: response.status,
          success: true,
          msisdn: data.msisdn || String(msisdn || '').trim(),
          subscriberStatus: data.status || 'Not Found',
          isActive: data.status === 'Active',
          data,
        },
        { url, method, requestBody, startedAt },
      );
    } catch (err) {
      throw stampRequest(wrapProviderError(err, 'getSubscriberInfo'), {
        url,
        method,
        requestBody,
        startedAt,
      });
    }
  };

  return {
    getJs,
    sendPin,
    verifyPin,
    getSubscriberInfo,
  };
};

export const asiacellBeecellProvider = createAsiacellBeecellProvider();
