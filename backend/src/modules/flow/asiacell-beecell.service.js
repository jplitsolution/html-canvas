import { randomUUID } from 'node:crypto';
import { getRepository } from '../../database/index.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { ApiConfig } from '../../database/entities/api-config.entity.js';
import { ApiCallType } from '../../database/entities/api-call-log.entity.js';
import { Visit, VisitStatus } from '../../database/entities/visit.entity.js';
import { VisitEventType } from '../../database/entities/visit-event.entity.js';
import { redisService } from '../../common/services/redis.service.js';
import { apiCallLogService } from './api-call-log.service.js';
import { analyticsService } from '../analytics/analytics.service.js';
import { postbackService } from '../partners/postback.service.js';
import { affiliateRcidFromVisit } from '../partners/helpers/postback-template.js';
import {
  asiacellBeecellProvider,
  ASIACELL_DEFAULTS,
} from './asiacell-beecell.provider.js';

const safeParseJson = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

export const extractClientIp = (req) => {
  const xff = req?.headers?.['x-forwarded-for'];
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first;
  }
  const xReal = req?.headers?.['x-real-ip'];
  if (xReal && String(xReal).trim()) return String(xReal).trim();
  const remote = req?.ip || req?.socket?.remoteAddress || '';
  return String(remote).replace(/^::ffff:/, '') || null;
};

const loadCampaignAndConfig = async ({ campaignId, visitId } = {}) => {
  let cid = campaignId ? Number(campaignId) : null;
  let visit = null;

  if (visitId) {
    visit = await getRepository(Visit).findOne({
      where: { id: Number(visitId) },
    });
    if (!cid && visit?.campaignId) cid = visit.campaignId;
  }

  if (!cid) {
    const err = new Error('campaignId is required');
    err.statusCode = 400;
    err.code = 'CAMPAIGN_ID_REQUIRED';
    throw err;
  }

  const campaign = await getRepository(Campaign).findOne({
    where: { id: cid },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    err.code = 'CAMPAIGN_NOT_FOUND';
    throw err;
  }

  const apiConfig = await getRepository(ApiConfig).findOne({
    where: { campaignId: campaign.id },
  });
  const parsed = safeParseJson(apiConfig?.otpConfigJson);
  const config = {
    baseUrl: parsed.baseUrl || ASIACELL_DEFAULTS.baseUrl,
    serviceId: parsed.serviceId || ASIACELL_DEFAULTS.serviceId,
    jsMethod: parsed.jsMethod || ASIACELL_DEFAULTS.jsMethod,
    jsPath: parsed.jsPath || ASIACELL_DEFAULTS.jsPath,
    sendPinMethod: parsed.sendPinMethod || ASIACELL_DEFAULTS.sendPinMethod,
    sendPinPath: parsed.sendPinPath || ASIACELL_DEFAULTS.sendPinPath,
    sendPinBody: parsed.sendPinBody || ASIACELL_DEFAULTS.sendPinBody,
    verifyPinMethod: parsed.verifyPinMethod || ASIACELL_DEFAULTS.verifyPinMethod,
    verifyPinPath: parsed.verifyPinPath || ASIACELL_DEFAULTS.verifyPinPath,
    verifyPinBody: parsed.verifyPinBody || ASIACELL_DEFAULTS.verifyPinBody,
    infoMethod: parsed.infoMethod || ASIACELL_DEFAULTS.infoMethod,
    infoPath: parsed.infoPath || ASIACELL_DEFAULTS.infoPath,
    successKey: parsed.successKey ?? ASIACELL_DEFAULTS.successKey,
    successValue: parsed.successValue ?? ASIACELL_DEFAULTS.successValue,
    timeoutMs: Math.max(
      15000,
      Number(parsed.timeoutMs) || ASIACELL_DEFAULTS.timeoutMs,
    ),
    pollIntervalMs: Number(parsed.pollIntervalMs) || 2500,
    pollTimeoutMs: Number(parsed.pollTimeoutMs) || 30000,
  };

  return { campaign, visit, config };
};

const safeLogCall = async (payload) => {
  try {
    await apiCallLogService.logCall(payload);
  } catch (err) {
    console.warn('[AsiacellBeecell] Failed to write api_call_log:', err?.message);
  }
};

export const asiacellBeecellService = {
  async getJs({ campaignId, visitId, req }) {
    const { campaign, config } = await loadCampaignAndConfig({
      campaignId,
      visitId,
    });
    const clientIp = extractClientIp(req);
    const requestId = randomUUID();

    try {
      const result = await asiacellBeecellProvider.getJs(config, {
        clientIp,
        requestId,
      });
      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_GET_JS,
        requestUrl: `${config.baseUrl}/api/v1/otp/js`,
        requestBody: { clientIp, requestId },
        responseStatus: result.status,
        responseBody: {
          success: result.success,
          trackerCode: result.trackerCode,
          trackerRequestId: result.trackerRequestId,
          hasScript: Boolean(result.script),
        },
        success: result.success,
        latencyMs: result.latencyMs,
      });

      return {
        success: result.success,
        trackerCode: result.trackerCode,
        trackerRequestId: result.trackerRequestId,
        antiFrauduniqId: result.antiFrauduniqId,
        script: result.script,
      };
    } catch (err) {
      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_GET_JS,
        requestUrl: `${config.baseUrl}/api/v1/otp/js`,
        requestBody: { clientIp, requestId },
        responseStatus: err.statusCode || 502,
        responseBody: err.providerData || { error: err.code, message: err.message },
        success: false,
        errorMessage: err.message,
        latencyMs: err.latencyMs || 0,
      });
      throw err;
    }
  },

  async sendPin({
    campaignId,
    visitId,
    msisdn,
    trackerRequestId,
    antiFrauduniqId,
    req,
  }) {
    const { campaign, config } = await loadCampaignAndConfig({
      campaignId,
      visitId,
    });
    const clientIp = extractClientIp(req);
    const requestId = randomUUID();

    try {
      const result = await asiacellBeecellProvider.sendPin(config, {
        msisdn,
        trackerRequestId,
        antiFrauduniqId,
        clientIp,
        requestId,
      });

      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_SEND_PIN,
        msisdn,
        requestUrl: `${config.baseUrl}/api/v1/otp/send-pin`,
        requestBody: { msisdn, trackerRequestId, clientIp, requestId },
        responseStatus: result.status,
        responseBody: {
          success: result.success,
          message: result.message,
          pinRequestId: result.pinRequestId,
          hasScript: Boolean(result.script),
        },
        success: result.success,
        errorMessage: result.success ? null : result.message,
        latencyMs: result.latencyMs,
      });

      if (visitId) {
        const parsedVisitId = Number(visitId);
        try {
          const visitUpdate = {};
          if (msisdn) visitUpdate.phone = msisdn;
          if (result.success) visitUpdate.visitStatus = VisitStatus.OTP_SHOWN;
          if (Object.keys(visitUpdate).length > 0) {
            await getRepository(Visit).update(
              { id: parsedVisitId },
              visitUpdate,
            );
          }
          await analyticsService.logEvent(parsedVisitId, VisitEventType.OTP_SEND, {
            source: 'asiacell_beecell',
            phone: msisdn,
            success: result.success,
            pinRequestId: result.pinRequestId || null,
            error: result.success ? null : result.message,
          });
        } catch (logErr) {
          console.warn('[AsiacellBeecell] sendPin visit log warning:', logErr?.message);
        }
      }

      return {
        success: result.success,
        message:
          result.message ||
          (result.success ? 'PIN sent successfully' : 'Failed to send PIN'),
        pinRequestId: result.pinRequestId,
        script: result.script,
      };
    } catch (err) {
      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_SEND_PIN,
        msisdn,
        requestUrl: `${config.baseUrl}/api/v1/otp/send-pin`,
        requestBody: { msisdn, trackerRequestId, clientIp, requestId },
        responseStatus: err.statusCode || 502,
        responseBody: err.providerData || { error: err.code, message: err.message },
        success: false,
        errorMessage: err.message,
        latencyMs: err.latencyMs || 0,
      });
      throw err;
    }
  },

  async verifyPin({ campaignId, visitId, msisdn, pin, pinRequestId, req }) {
    const { campaign, visit, config } = await loadCampaignAndConfig({
      campaignId,
      visitId,
    });
    const clientIp = extractClientIp(req);
    const requestId = randomUUID();

    try {
      const result = await asiacellBeecellProvider.verifyPin(config, {
        msisdn,
        pin,
        pinRequestId,
        clientIp,
        requestId,
      });

      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_VERIFY_PIN,
        msisdn,
        requestUrl: `${config.baseUrl}/api/v1/otp/verify-pin`,
        requestBody: { msisdn, pin: '***', pinRequestId, clientIp, requestId },
        responseStatus: result.status,
        responseBody: {
          success: result.success,
          message: result.message,
        },
        success: result.success,
        errorMessage: result.success ? null : result.message,
        latencyMs: result.latencyMs,
      });

      if (visitId) {
        const parsedVisitId = Number(visitId);
        try {
          if (result.success) {
            await getRepository(Visit).update(
              { id: parsedVisitId },
              {
                ...(msisdn ? { phone: msisdn } : {}),
                otpVerifiedAt: new Date(),
              },
            );
          }
          await analyticsService.logEvent(parsedVisitId, VisitEventType.OTP_VERIFY, {
            source: 'asiacell_beecell',
            phone: msisdn,
            success: result.success,
            pinRequestId: pinRequestId || null,
            error: result.success ? null : result.message,
          });
        } catch (logErr) {
          console.warn('[AsiacellBeecell] verifyPin visit log warning:', logErr?.message);
        }
      }

      if (result.success) {
        try {
          await postbackService.registerPending({
            visitId: visit?.id || (visitId ? Number(visitId) : null),
            msisdn,
            campaignId: campaign.id,
            vendorId: visit?.vendorId || null,
            clickId: visit?.clickId || '',
            rcid: visit ? affiliateRcidFromVisit(visit) : '',
            campid: visit?.campid || '',
            trackingCampid: visit?.trackingCampid || campaign.trackingId || '',
          });
        } catch (pbErr) {
          console.warn(
            '[AsiacellBeecell] registerPending warning:',
            pbErr?.message,
          );
        }
      }

      return {
        success: result.success,
        message:
          result.message ||
          (result.success
            ? 'PIN verified successfully'
            : 'PIN verification failed'),
      };
    } catch (err) {
      await safeLogCall({
        visitId: visitId ? Number(visitId) : null,
        campaignId: campaign.id,
        callType: ApiCallType.ASIACELL_VERIFY_PIN,
        msisdn,
        requestUrl: `${config.baseUrl}/api/v1/otp/verify-pin`,
        requestBody: { msisdn, pin: '***', pinRequestId, clientIp, requestId },
        responseStatus: err.statusCode || 502,
        responseBody: err.providerData || { error: err.code, message: err.message },
        success: false,
        errorMessage: err.message,
        latencyMs: err.latencyMs || 0,
      });
      throw err;
    }
  },

  async getSubscriberInfo({ campaignId, visitId, msisdn, req }) {
    const { campaign, config } = await loadCampaignAndConfig({
      campaignId,
      visitId,
    });
    const clientIp = extractClientIp(req);
    const requestId = randomUUID();

    const result = await asiacellBeecellProvider.getSubscriberInfo(config, {
      msisdn,
      serviceId: config.serviceId,
      clientIp,
      requestId,
    });

    await safeLogCall({
      visitId: visitId ? Number(visitId) : null,
      campaignId: campaign.id,
      callType: ApiCallType.ASIACELL_USER_INFO,
      msisdn: result.msisdn,
      requestUrl: `${config.baseUrl}/api/v1/subscribers/${result.msisdn}/info`,
      requestBody: { serviceId: config.serviceId, requestId },
      responseStatus: result.status,
      responseBody: result.data,
      success: true,
      latencyMs: result.latencyMs,
    });

    // Confirm conversion only when Beecell live /info returns "Active" ("confirm pe")
    if (result.isActive) {
      if (visitId) {
        const parsedVisitId = Number(visitId);
        try {
          await getRepository(Visit).update(
            { id: parsedVisitId },
            {
              ...(result.msisdn ? { phone: result.msisdn } : {}),
              visitStatus: VisitStatus.SUBSCRIBED,
            },
          );
          await analyticsService.logEvent(parsedVisitId, VisitEventType.SUBSCRIBED, {
            source: 'asiacell_beecell',
            phone: result.msisdn,
            status: result.subscriberStatus,
          });
        } catch (logErr) {
          console.warn('[AsiacellBeecell] info visit log warning:', logErr?.message);
        }
      }
      const dedupKey = `asiacell:confirmed:${visitId || result.msisdn}`;
      const acquired = await redisService.setNx(dedupKey, '1', 86400 * 7).catch(() => true);
      if (acquired) {
        try {
          await postbackService.processOperatorCallback({
            msisdn: result.msisdn,
            status: 'ACTIVE',
            visitId: visitId ? Number(visitId) : undefined,
            campaignId: campaign.id,
          });
        } catch (cbErr) {
          console.warn(
            '[AsiacellBeecell] Confirm conversion warning:',
            cbErr?.message,
          );
        }
      }
    }

    return {
      msisdn: result.msisdn,
      status: result.subscriberStatus,
      isActive: result.isActive,
    };
  },
};
