import { randomUUID } from 'node:crypto';
import axios from 'axios';

export const ASIACELL_DEFAULTS = Object.freeze({
  baseUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell',
  serviceId: 13237,
  timeoutMs: 20000,
});

const cleanBaseUrl = (baseUrl) =>
  String(baseUrl || ASIACELL_DEFAULTS.baseUrl).trim().replace(/\/+$/, '');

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

export const createAsiacellBeecellProvider = (http = axios) => {
  const timeoutFrom = (config) =>
    Math.max(15000, Number(config?.timeoutMs) || ASIACELL_DEFAULTS.timeoutMs);

  const getJs = async (config, { clientIp, requestId } = {}) => {
    const url = `${cleanBaseUrl(config?.baseUrl)}/api/v1/otp/js`;
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method: 'GET',
        url,
        timeout: timeoutFrom(config),
        headers: buildHeaders({ clientIp, requestId }),
      });
      const data = response?.data || {};
      return {
        status: response.status,
        success: data.success === true,
        trackerCode: data.trackerCode || null,
        trackerRequestId: data.trackerRequestId || null,
        // Preserve raw antiFrauduniqId (leading/trailing spaces MUST NOT be trimmed)
        antiFrauduniqId:
          data.antiFrauduniqId !== undefined ? data.antiFrauduniqId : null,
        script: data.script ?? null,
        data,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      const wrapped = wrapProviderError(err, 'getJs');
      wrapped.latencyMs = Date.now() - startedAt;
      throw wrapped;
    }
  };

  const sendPin = async (
    config,
    { msisdn, trackerRequestId, antiFrauduniqId, clientIp, requestId } = {},
  ) => {
    const url = `${cleanBaseUrl(config?.baseUrl)}/api/v1/otp/send-pin`;
    const payload = {
      msisdn: String(msisdn || '').trim(),
      trackerRequestId: String(trackerRequestId || '').trim(),
      // Exact raw value from Get JS — never trim spaces
      antiFrauduniqId: antiFrauduniqId === undefined || antiFrauduniqId === null
        ? ''
        : String(antiFrauduniqId),
    };
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method: 'POST',
        url,
        data: payload,
        timeout: timeoutFrom(config),
        headers: buildHeaders({ clientIp, requestId, hasBody: true }),
      });
      const data = response?.data || {};
      return {
        status: response.status,
        success: data.success === true,
        message: data.message || '',
        pinRequestId: data.pinRequestId || null,
        script: data.script ?? null,
        data,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      const wrapped = wrapProviderError(err, 'sendPin');
      wrapped.latencyMs = Date.now() - startedAt;
      throw wrapped;
    }
  };

  const verifyPin = async (
    config,
    { msisdn, pin, pinRequestId, clientIp, requestId } = {},
  ) => {
    const url = `${cleanBaseUrl(config?.baseUrl)}/api/v1/otp/verify-pin`;
    const payload = {
      msisdn: String(msisdn || '').trim(),
      pin: String(pin || '').trim(),
      pinRequestId: String(pinRequestId || '').trim(),
    };
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method: 'POST',
        url,
        data: payload,
        timeout: timeoutFrom(config),
        headers: buildHeaders({ clientIp, requestId, hasBody: true }),
      });
      const data = response?.data || {};
      return {
        status: response.status,
        success: data.success === true,
        message: data.message || '',
        data,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      const wrapped = wrapProviderError(err, 'verifyPin');
      wrapped.latencyMs = Date.now() - startedAt;
      throw wrapped;
    }
  };

  const getSubscriberInfo = async (
    config,
    { msisdn, serviceId, clientIp, requestId } = {},
  ) => {
    const cleanMsisdn = encodeURIComponent(String(msisdn || '').trim());
    const url = `${cleanBaseUrl(config?.baseUrl)}/api/v1/subscribers/${cleanMsisdn}/info`;
    const sid = Number(serviceId || config?.serviceId || ASIACELL_DEFAULTS.serviceId);
    const startedAt = Date.now();
    try {
      const response = await http.request({
        method: 'GET',
        url,
        params: { serviceId: sid },
        timeout: timeoutFrom(config),
        headers: buildHeaders({ clientIp, requestId }),
      });
      const data = response?.data || {};
      return {
        status: response.status,
        msisdn: data.msisdn || String(msisdn || '').trim(),
        subscriberStatus: data.status || 'Not Found',
        isActive: data.status === 'Active',
        data,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      const wrapped = wrapProviderError(err, 'getSubscriberInfo');
      wrapped.latencyMs = Date.now() - startedAt;
      throw wrapped;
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
