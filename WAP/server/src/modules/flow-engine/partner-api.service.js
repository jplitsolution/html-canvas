import axios from 'axios';
import { getRepo } from '../../infra/database.js';
import { ApiCallLog } from '../../database/entities/index.js';

function parseJson(raw, fallback = {}) {
  if (!raw) return fallback;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return fallback;
  }
}

export function resolveApiTemplate(templateStr, vars = {}) {
  let out = String(templateStr || '');
  for (const [k, v] of Object.entries(vars)) {
    const val = v != null ? String(v) : '';
    out = out
      .split(`{{${k}}}`).join(val)
      .split(`{{$${k}}}`).join(val)
      .split(`{${k}}`).join(val);
  }
  return out;
}

async function logCall({
  visitId,
  campaignId,
  msisdn,
  rcid,
  clickId,
  callType,
  requestUrl,
  requestBody,
  responseStatus,
  responseBody,
  success,
  errorMessage,
}) {
  try {
    await getRepo(ApiCallLog).save(
      getRepo(ApiCallLog).create({
        visitId: visitId || null,
        campaignId: campaignId || null,
        msisdn: msisdn || null,
        rcid: rcid || null,
        clickId: clickId || null,
        callType,
        requestUrl: requestUrl || null,
        requestBody: requestBody ? String(requestBody).slice(0, 2000) : null,
        responseStatus: responseStatus || null,
        responseBody: responseBody ? String(responseBody).slice(0, 2000) : null,
        success: Boolean(success),
        errorMessage: errorMessage || null,
      }),
    );
  } catch {
    /* non-fatal logging error */
  }
}

export const partnerApiService = {
  async checkBlocklist(apiConfig, ctx = {}) {
    if (!apiConfig?.blocklistApi) return { blocked: false };
    const headers = parseJson(apiConfig.headersJson, {});
    const url = resolveApiTemplate(apiConfig.blocklistApi, {
      msisdn: ctx.phone || '',
      click_id: ctx.clickId || '',
      rcid: ctx.rcid || '',
      country: ctx.country || '',
      operator: ctx.operator || '',
    });

    try {
      const res = await axios.get(url, { headers, timeout: 8000 });
      const data = res.data || {};
      const blocked =
        data.blocked === true ||
        String(data.status || '').toUpperCase() === 'BLOCKED';
      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'blocklist',
        requestUrl: url,
        responseStatus: res.status,
        responseBody: JSON.stringify(data),
        success: true,
      });
      return { blocked, reason: data.reason || null, raw: data };
    } catch (err) {
      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'blocklist',
        requestUrl: url,
        responseStatus: err.response?.status,
        success: false,
        errorMessage: err.message,
      });
      return { blocked: false };
    }
  },

  async checkSubscription(apiConfig, ctx = {}) {
    if (!apiConfig?.subscriptionApi) {
      return { isActive: false, shouldSkipSubscribe: false, status: 'UNKNOWN' };
    }
    const headers = parseJson(apiConfig.headersJson, {});
    const url = resolveApiTemplate(apiConfig.subscriptionApi, {
      msisdn: ctx.phone || '',
      serviceId: ctx.serviceId || '',
      click_id: ctx.clickId || '',
      rcid: ctx.rcid || '',
    });

    try {
      const res = await axios.get(url, { headers, timeout: 8000 });
      const data = res.data || {};
      const statusStr = String(data.status || data.subscriptionStatus || '').toUpperCase();
      const isActive =
        data.active === true ||
        data.subscribed === true ||
        statusStr === 'ACTIVE' ||
        statusStr === 'SUBSCRIBED';

      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'checksub',
        requestUrl: url,
        responseStatus: res.status,
        responseBody: JSON.stringify(data),
        success: true,
      });

      return {
        isActive,
        shouldSkipSubscribe: isActive,
        status: statusStr || (isActive ? 'ACTIVE' : 'INACTIVE'),
        raw: data,
      };
    } catch (err) {
      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'checksub',
        requestUrl: url,
        responseStatus: err.response?.status,
        success: false,
        errorMessage: err.message,
      });
      return { isActive: false, shouldSkipSubscribe: false, status: 'ERROR' };
    }
  },

  async subscribe(apiConfig, ctx = {}) {
    if (!apiConfig?.subscribeApi) {
      // If no external subscribeApi configured, treat as local simulated success
      return { outcome: 'SUBSCRIBED', success: true, status: 'SUBSCRIBED' };
    }
    const headers = parseJson(apiConfig.headersJson, {});
    const url = resolveApiTemplate(apiConfig.subscribeApi, {
      msisdn: ctx.phone || '',
      pack: ctx.pack || 'daily',
      serviceId: ctx.serviceId || '',
      click_id: ctx.clickId || '',
      rcid: ctx.rcid || '',
    });

    try {
      const res = await axios.get(url, { headers, timeout: 10000 });
      const data = res.data || {};
      const statusStr = String(data.status || '').toUpperCase();
      const code = data.responseCode != null ? String(data.responseCode) : null;

      let outcome = 'SUBSCRIBED';
      if (statusStr === 'LOW_BALANCE' || code === '402') outcome = 'LOW_BALANCE';
      else if (statusStr === 'PENDING' || code === '102') outcome = 'PENDING';
      else if (statusStr === 'BLOCKED') outcome = 'BLOCKED';
      else if (statusStr === 'ERROR' || (code && code !== '0')) outcome = 'ERROR';

      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'subscribe',
        requestUrl: url,
        responseStatus: res.status,
        responseBody: JSON.stringify(data),
        success: outcome === 'SUBSCRIBED' || outcome === 'PENDING',
      });

      return { outcome, success: outcome === 'SUBSCRIBED', status: statusStr || outcome, raw: data };
    } catch (err) {
      await logCall({
        ...ctx,
        msisdn: ctx.phone,
        callType: 'subscribe',
        requestUrl: url,
        responseStatus: err.response?.status,
        success: false,
        errorMessage: err.message,
      });
      return { outcome: 'ERROR', success: false, error: err.message };
    }
  },
};
