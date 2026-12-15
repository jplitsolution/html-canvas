import axios from 'axios';
import { getRedisClient } from '../../infra/redis.js';
import { getRepo } from '../../infra/database.js';
import { ApiCallLog } from '../../database/entities/index.js';
import { resolveApiTemplate } from '../flow-engine/partner-api.service.js';
import { reserveOtpSend } from './send-limit.helper.js';

function parseHeaders(headersJson) {
  if (!headersJson) return {};
  try {
    return typeof headersJson === 'string' ? JSON.parse(headersJson) : headersJson;
  } catch {
    return {};
  }
}

function getSuccessRule(config) {
  return {
    key: String(config?.successKey || config?.success_key || 'responseCode').trim() || 'responseCode',
    value: String(config?.successValue ?? config?.success_value ?? '0').trim(),
  };
}

function isBusinessSuccess(data, config) {
  if (!data || typeof data !== 'object') return false;
  const { key, value } = getSuccessRule(config);
  if (data[key] !== undefined && data[key] !== null) {
    return String(data[key]) === value;
  }
  if (data.response != null) {
    return String(data.response).toUpperCase() === 'SUCCESS';
  }
  return false;
}

async function logOtpCall(entry) {
  try {
    await getRepo(ApiCallLog).save(getRepo(ApiCallLog).create(entry));
  } catch {
    /* ignore */
  }
}

export const partnerOtpProvider = {
  async sendOtp(phone, config = {}, context = {}) {
    const sendUrl = config.sendUrl || config.send_url || config.url;
    if (!sendUrl) {
      const err = new Error('Partner OTP sendUrl is not configured in API Config');
      err.statusCode = 400;
      throw err;
    }

    const redis = getRedisClient();
    await reserveOtpSend(redis, phone, config);

    const method = String(config.method || 'GET').toUpperCase();
    const headers = parseHeaders(context.headersJson);
    const vars = {
      msisdn: phone,
      phone,
      serviceId: context.serviceId || '',
      click_id: context.clickId || '',
      rcid: context.rcid || '',
      txid: context.txid || '',
    };
    const url = resolveApiTemplate(sendUrl, vars);

    try {
      const res =
        method === 'POST'
          ? await axios.post(url, vars, { headers, timeout: 10000 })
          : await axios.get(url, { headers, timeout: 10000 });
      const data = res.data || {};
      const ok = isBusinessSuccess(data, config);

      await logOtpCall({
        visitId: context.visitId || null,
        campaignId: context.campaignId || null,
        msisdn: phone,
        rcid: context.rcid || null,
        clickId: context.clickId || null,
        callType: 'otp_send',
        requestUrl: url,
        responseStatus: res.status,
        responseBody: JSON.stringify(data).slice(0, 2000),
        success: ok,
        errorMessage: ok ? null : data.responseMessage || data.message || 'OTP send failed',
      });

      if (!ok) {
        const err = new Error(data.responseMessage || data.message || 'Partner OTP send failed');
        err.statusCode = 400;
        throw err;
      }

      return {
        success: true,
        txid: data.txid || data.transactionId || null,
        message: data.responseMessage || 'OTP sent',
        raw: data,
      };
    } catch (err) {
      if (err.statusCode) throw err;
      await logOtpCall({
        visitId: context.visitId || null,
        campaignId: context.campaignId || null,
        msisdn: phone,
        callType: 'otp_send',
        requestUrl: url,
        responseStatus: err.response?.status || null,
        success: false,
        errorMessage: err.message,
      });
      const e = new Error(err.response?.data?.responseMessage || err.message || 'OTP send failed');
      e.statusCode = 502;
      throw e;
    }
  },

  async verifyOtp(phone, otp, config = {}, context = {}) {
    const verifyUrl = config.verifyUrl || config.verify_url;
    if (!verifyUrl) {
      const err = new Error('Partner OTP verifyUrl is not configured in API Config');
      err.statusCode = 400;
      throw err;
    }

    const method = String(config.method || 'GET').toUpperCase();
    const headers = parseHeaders(context.headersJson);
    const vars = {
      msisdn: phone,
      phone,
      otp,
      pin: otp,
      serviceId: context.serviceId || '',
      click_id: context.clickId || '',
      rcid: context.rcid || '',
      txid: context.txid || '',
    };
    const url = resolveApiTemplate(verifyUrl, vars);

    try {
      const res =
        method === 'POST'
          ? await axios.post(url, vars, { headers, timeout: 10000 })
          : await axios.get(url, { headers, timeout: 10000 });
      const data = res.data || {};
      const ok = isBusinessSuccess(data, config);

      await logOtpCall({
        visitId: context.visitId || null,
        campaignId: context.campaignId || null,
        msisdn: phone,
        rcid: context.rcid || null,
        clickId: context.clickId || null,
        callType: 'otp_verify',
        requestUrl: url,
        responseStatus: res.status,
        responseBody: JSON.stringify(data).slice(0, 2000),
        success: ok,
        errorMessage: ok ? null : data.responseMessage || data.message || 'Invalid OTP',
      });

      if (!ok) {
        const err = new Error(data.responseMessage || data.message || 'Invalid OTP');
        err.statusCode = 400;
        throw err;
      }

      return { success: true, message: data.responseMessage || 'OTP verified', raw: data };
    } catch (err) {
      if (err.statusCode) throw err;
      await logOtpCall({
        visitId: context.visitId || null,
        campaignId: context.campaignId || null,
        msisdn: phone,
        callType: 'otp_verify',
        requestUrl: url,
        responseStatus: err.response?.status || null,
        success: false,
        errorMessage: err.message,
      });
      const e = new Error(err.response?.data?.responseMessage || err.message || 'OTP verify failed');
      e.statusCode = 502;
      throw e;
    }
  },
};
