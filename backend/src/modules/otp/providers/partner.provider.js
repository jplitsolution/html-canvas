import axios from 'axios';
import { redisService } from '../../../common/services/redis.service.js';
import { reserveOtpSend } from '../helpers/send-limit.js';

const parseHeaders = (headersJson) => {
  if (!headersJson) return {};
  try {
    return JSON.parse(headersJson);
  } catch {
    return {};
  }
};

export const resolveTemplate = (templateStr, variables, { encodeValues = false } = {}) => {
  let result = String(templateStr || '');
  const encode = (raw) => {
    const value = raw != null ? String(raw) : '';
    return encodeValues ? encodeURIComponent(value) : value;
  };
  for (const [key, val] of Object.entries(variables)) {
    const value = encode(val);
    result = result.split(`{{${key}}}`).join(value);
    result = result.split(`{{$${key}}}`).join(value);
    result = result.split(`{${key}}`).join(value);
    result = result.split(`#${key.toUpperCase()}#`).join(value);
    result = result.split(`#${key.toLowerCase()}#`).join(value);
  }
  const androidId =
    variables.txid || variables.clickId || variables.visitId || '';
  if (androidId) {
    const encodedAndroidId = encode(androidId);
    result = result.split('#ANDROIDID#').join(encodedAndroidId);
    result = result.split('#androidid#').join(encodedAndroidId);
    result = result.split('{{androidId}}').join(encodedAndroidId);
    result = result.split('{{ANDROIDID}}').join(encodedAndroidId);
  }
  return result;
};

const vendorClickId = (context = {}) =>
  String(context.rcid || context.click_id || context.clickId || '').trim();

const mapSubServiceId = (pack) => {
  const p = (pack || 'daily').toLowerCase();
  if (p === 'weekly') return 'HWeekly';
  if (p === 'monthly') return 'HMonthly';
  return 'HDaily';
};

/** Tick defaults: responseCode === "0" means success. Overridable via config. */
export const getSuccessRule = (config) => ({
  key: String(config?.successKey || config?.success_key || 'responseCode').trim() || 'responseCode',
  value: String(
    config?.successValue ?? config?.success_value ?? '0',
  ).trim(),
});

const getFieldValue = (data, key) => {
  if (!data || !key) return null;
  if (data[key] !== undefined && data[key] !== null) return data[key];
  const snake = key
    .replace(/([A-Z])/g, '_$1')
    .replace(/__/g, '_')
    .toLowerCase()
    .replace(/^_/, '');
  if (snake !== key && data[snake] !== undefined && data[snake] !== null) {
    return data[snake];
  }
  return null;
};

const getBusinessCode = (data, config) => {
  const { key } = getSuccessRule(config);
  const raw = getFieldValue(data, key);
  if (raw === undefined || raw === null) return null;
  return String(raw);
};

/** Tick / SubOTP business codes (HTTP may still be 200). */
const PARTNER_RESPONSE_MESSAGES = {
  0: 'Success',
  1001: 'OTP expired or not found. Please request a new code.',
  1002: 'OTP mismatch. Please check the code and try again.',
  400: 'Missing or invalid request parameter.',
  500: 'Partner internal server error. Please try again.',
};

const isBusinessSuccess = (data, config) => {
  if (!data || typeof data !== 'object') return null;
  const { key, value } = getSuccessRule(config);
  const actual = getFieldValue(data, key);
  if (actual === undefined || actual === null) {
    // AE-style partners: { "response": "SUCCESS" | "FAIL" } when key is responseCode
    if (data.response != null) {
      const r = String(data.response).toUpperCase();
      if (r === 'SUCCESS') return true;
      if (r === 'FAIL' || r === 'FAILED') return false;
    }
    return null;
  }
  return String(actual) === value;
};

const formatPartnerError = (data, config, fallback) => {
  const code = getBusinessCode(data, config);
  const { key, value } = getSuccessRule(config);
  const mapped = code ? PARTNER_RESPONSE_MESSAGES[code] : null;
  const apiMsg = data?.responseMessage || data?.response_message || data?.message;
  if (mapped && code !== value) {
    return mapped;
  }
  if (apiMsg) return apiMsg;
  if (code != null) {
    return `Partner error: ${key}=${code} (success when ${key}=${value})`;
  }
  return fallback;
};

const withRequestMeta = (result, { requestUrl, requestBody }) => ({
  ...result,
  requestUrl: requestUrl || null,
  requestBody: requestBody || null,
});

export const partnerProvider = {
  sendOtp: async (phone, otp, config, context) => {
    const sendUrl = config?.sendUrl || config?.send_url || config?.url;
    const method = (config?.method || 'GET').toUpperCase();
    const headers = parseHeaders(
      config?.headersJson || config?.headers_json || config?.headers,
    );
    const bodyTemplate =
      config?.bodyJson || config?.body_json || config?.body || '';
    const successRule = getSuccessRule(config);

    if (!sendUrl) {
      const errorMsg = 'Partner Send OTP URL missing (sendUrl)';
      console.error(errorMsg);
      return withRequestMeta(
        { success: false, error: errorMsg, successRule },
        { requestUrl: null, requestBody: null, otp },
      );
    }

    const pack = (context?.pack || 'daily').toLowerCase();
    const vendorClick = vendorClickId(context);
    const templateVariables = {
      phone,
      msisdn: phone,
      otp: otp || '',
      pin: otp || '',
      pack,
      subServiceId: mapSubServiceId(pack),
      campaign: context?.campaignName || '',
      campaignId: context?.campaignId != null ? String(context.campaignId) : '',
      visitId: context?.visitId ? String(context.visitId) : '',
      clickId: context?.clickId || vendorClick,
      click_id: vendorClick,
      campid: context?.campid || '',
      rcid: context?.rcid || vendorClick,
      tracking_campid: context?.trackingCampid || context?.tracking_campid || '',
      trackingCampid: context?.trackingCampid || context?.tracking_campid || '',
      ip: context?.ip || '',
      ua: context?.ua || '',
      txid:
        context?.txid ||
        vendorClick ||
        context?.clickId ||
        (context?.visitId ? String(context.visitId) : ''),
      ...(context?.extraVariables || {}),
    };

    const resolvedUrl = resolveTemplate(sendUrl, templateVariables, {
      encodeValues: true,
    });
    const rawBodyStr =
      typeof bodyTemplate === 'object' && bodyTemplate !== null
        ? JSON.stringify(bodyTemplate)
        : String(bodyTemplate || '');
    const resolvedBodyStr = resolveTemplate(rawBodyStr, templateVariables);
    const meta = { requestUrl: resolvedUrl, requestBody: resolvedBodyStr || null, otp };

    await reserveOtpSend(redisService.getClient(), phone, config);

    try {
      let response;
      if (method === 'GET') {
        response = await axios.get(resolvedUrl, { headers, timeout: 10000 });
      } else {
        const bodyObj = resolvedBodyStr ? JSON.parse(resolvedBodyStr) : {};
        response = await axios({
          method,
          url: resolvedUrl,
          data: bodyObj,
          headers,
          timeout: 10000,
        });
      }

      const data = response.data;
      const codeSuccess = isBusinessSuccess(data, config);
      const businessCode = getBusinessCode(data, config);

      if (codeSuccess === false) {
        const msg = formatPartnerError(data, config, 'OTP send failed');
        console.warn(`Partner send rejected: ${msg}`);
        return withRequestMeta(
          {
            success: false,
            error: msg,
            responseCode: businessCode,
            successRule,
            rawResponse: data,
            httpStatus: response.status,
          },
          meta,
        );
      }

      if (codeSuccess === null) {
        // Configured success key missing from body — do not treat bare HTTP 200 as OTP success
        return withRequestMeta(
          {
            success: false,
            error: `Partner response missing "${successRule.key}". Expected ${successRule.key}=${successRule.value} for success.`,
            responseCode: businessCode,
            successRule,
            rawResponse: data,
            httpStatus: response.status,
          },
          meta,
        );
      }

      const providerRequestId = String(
        data?.transactionId ??
          data?.transaction_id ??
          data?.referenceId ??
          data?.reference_id ??
          data?.requestId ??
          data?.request_id ??
          data?.txnId ??
          data?.txn_id ??
          data?.otpId ??
          data?.otp_id ??
          data?.id ??
          'partner-txn-id',
      );

      return withRequestMeta(
        {
          success: true,
          providerRequestId,
          responseCode: businessCode,
          successRule,
          rawResponse: data,
          httpStatus: response.status,
          message:
            data?.responseMessage ||
            data?.response_message ||
            `OTP send OK (${successRule.key}=${successRule.value})`,
        },
        meta,
      );
    } catch (error) {
      const data = error.response?.data;
      const errorMsg = formatPartnerError(
        data,
        config,
        data?.message || error.message || 'OTP send failed',
      );
      console.error(`Partner send failed: ${errorMsg}`);
      return withRequestMeta(
        {
          success: false,
          error: errorMsg,
          responseCode: getBusinessCode(data, config),
          successRule,
          rawResponse: data || null,
          httpStatus: error.response?.status,
        },
        meta,
      );
    }
  },

  verifyOtp: async (phone, otp, providerRequestId, config, context = {}) => {
    const verifyUrl = config?.verifyUrl || config?.verify_url;
    const method = (
      config?.verifyMethod ||
      config?.verify_method ||
      'GET'
    ).toUpperCase();
    const headers = parseHeaders(
      config?.headersJson || config?.headers_json || config?.headers,
    );
    const bodyTemplate =
      config?.verifyBodyJson ||
      config?.verify_body_json ||
      config?.verifyBody ||
      '';
    const successRule = getSuccessRule(config);

    if (!verifyUrl) {
      const errorMsg = 'Partner Verify OTP URL missing (verifyUrl)';
      console.error(errorMsg);
      return withRequestMeta(
        { success: false, error: errorMsg, successRule },
        { requestUrl: null, requestBody: null, otp },
      );
    }

    const vendorClick = vendorClickId(context);
    const templateVariables = {
      phone,
      msisdn: phone,
      otp,
      code: otp,
      pin: otp,
      providerRequestId,
      referenceId: providerRequestId,
      transactionId: providerRequestId,
      ip: context?.ip || '',
      ua: context?.ua || '',
      txid:
        context?.txid ||
        vendorClick ||
        context?.clickId ||
        providerRequestId ||
        (context?.visitId ? String(context.visitId) : ''),
      clickId: context?.clickId || vendorClick,
      click_id: vendorClick,
      campid: context?.campid || '',
      rcid: context?.rcid || vendorClick,
      tracking_campid: context?.trackingCampid || context?.tracking_campid || '',
      trackingCampid: context?.trackingCampid || context?.tracking_campid || '',
      visitId: context?.visitId ? String(context.visitId) : '',
      campaignId: context?.campaignId != null ? String(context.campaignId) : '',
      ...(context?.extraVariables || {}),
    };

    const resolvedUrl = resolveTemplate(verifyUrl, templateVariables, {
      encodeValues: true,
    });
    const rawBodyStr =
      typeof bodyTemplate === 'object' && bodyTemplate !== null
        ? JSON.stringify(bodyTemplate)
        : String(bodyTemplate || '');
    const resolvedBodyStr = resolveTemplate(rawBodyStr, templateVariables);
    const meta = { requestUrl: resolvedUrl, requestBody: resolvedBodyStr || null, otp };

    try {
      let response;
      if (method === 'GET') {
        response = await axios.get(resolvedUrl, { headers, timeout: 10000 });
      } else {
        const bodyObj = resolvedBodyStr ? JSON.parse(resolvedBodyStr) : {};
        response = await axios({
          method,
          url: resolvedUrl,
          data: bodyObj,
          headers,
          timeout: 10000,
        });
      }

      const data = response.data;
      const codeSuccess = isBusinessSuccess(data, config);
      const businessCode = getBusinessCode(data, config);

      if (codeSuccess === true) {
        return withRequestMeta(
          {
            success: true,
            responseCode: businessCode,
            successRule,
            rawResponse: data,
            httpStatus: response.status,
            message:
              data?.responseMessage ||
              data?.response_message ||
              `OTP verify OK (${successRule.key}=${successRule.value})`,
          },
          meta,
        );
      }

      if (codeSuccess === false) {
        const msg = formatPartnerError(data, config, 'OTP verification failed');
        return withRequestMeta(
          {
            success: false,
            error: msg,
            responseCode: businessCode,
            successRule,
            rawResponse: data,
            httpStatus: response.status,
          },
          meta,
        );
      }

      return withRequestMeta(
        {
          success: false,
          error: `Partner response missing "${successRule.key}". Expected ${successRule.key}=${successRule.value} for success.`,
          responseCode: businessCode,
          successRule,
          rawResponse: data,
          httpStatus: response.status,
        },
        meta,
      );
    } catch (error) {
      const data = error.response?.data;
      const errorMsg = formatPartnerError(
        data,
        config,
        data?.message || error.message || 'OTP verification failed',
      );
      console.error(`Partner verification failed with error: ${errorMsg}`);
      return withRequestMeta(
        {
          success: false,
          error: errorMsg,
          responseCode: getBusinessCode(data, config),
          successRule,
          rawResponse: data || null,
          httpStatus: error.response?.status,
        },
        meta,
      );
    }
  },
};
