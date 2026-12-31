import { randomUUID } from 'node:crypto';
import { getRepository } from '../../database/index.js';
import { ApiConfig } from '../../database/entities/api-config.entity.js';
import { ApiCallType } from '../../database/entities/api-call-log.entity.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { CampaignTracking } from '../../database/entities/campaign-tracking.entity.js';
import { Vendor } from '../../database/entities/vendor.entity.js';
import { Visit, VisitStatus } from '../../database/entities/visit.entity.js';
import { redisService } from '../../common/services/redis.service.js';
import { cappingService } from '../campaigns/capping.service.js';
import { HELD_OTP_MESSAGE } from '../otp/helpers/payout.js';
import { resolveApprovalHold } from '../otp/helpers/approval-control.js';
import { queueExposeConversionPostback } from '../partners/helpers/expose-postback.js';
import { postbackService } from '../partners/postback.service.js';
import { apiCallLogService } from './api-call-log.service.js';
import {
  asiacellBeecellProvider,
  ASIACELL_DEFAULTS,
} from './asiacell-beecell.provider.js';
import { buildAsiacellCallLog, extractClientIp } from './asiacell-beecell.service.js';
import { VisitEventType } from '../../database/entities/visit-event.entity.js';
import { analyticsService } from '../analytics/analytics.service.js';
import { flowEngineService } from './flow-engine.service.js';

const httpError = (message, statusCode, code) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
};

const safeParseJson = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const cleanPhone = (value) => String(value || '').replace(/\D/g, '');

const pickInput = (req, ...keys) => {
  for (const key of keys) {
    const val = req?.body?.[key] ?? req?.query?.[key];
    if (val !== undefined && val !== null && val !== '') {
      return val;
    }
  }
  return undefined;
};

const publicVerifyHold = (visit) => ({
  success: false,
  status: 'OTP_MISMATCH',
  error: HELD_OTP_MESSAGE,
  message: HELD_OTP_MESSAGE,
  visitId: visit?.id || undefined,
});

export const createAsiacellBeecellExposeService = ({
  provider = asiacellBeecellProvider,
  callLogger = apiCallLogService,
  repoFactory = getRepository,
  capping = cappingService,
  approvalResolver = resolveApprovalHold,
  postbackQueuer = queueExposeConversionPostback,
  postback = postbackService,
  redis = redisService,
} = {}) => {
  const safeLog = async (payload) => {
    try {
      const write = callLogger.record || callLogger.logCall;
      if (!write) return;
      await write.call(callLogger, payload);
    } catch (err) {
      console.warn('[AsiacellExpose] Failed to write api_call_log:', err?.message);
    }
  };

  const logOperator = async (fields) => {
    await safeLog(buildAsiacellCallLog(fields));
  };

  const logVisit = async (visitId, eventType, metadata) => {
    if (!visitId) return;
    try {
      await analyticsService.logEvent(Number(visitId), eventType, metadata);
    } catch (err) {
      console.warn('[AsiacellExpose] visit event failed:', err?.message);
    }
  };

  const assertAsiacellApiExpose = (campaign) => {
    if (!campaign) {
      throw httpError('Campaign not found', 404, 'CAMPAIGN_NOT_FOUND');
    }
    const mode = flowEngineService.normalizeMode(campaign.verificationMode);
    const flowConfig = flowEngineService.parseFlowConfig(campaign.flowConfig);
    if (mode !== 'ASIACELL_BEECELL' || !flowEngineService.isApiExposeFlow(flowConfig)) {
      throw httpError(
        'This campaign does not expose Asiacell Beecell APIs. Set Asiacell Iraq (Beecell) → API expose in Subscription flow.',
        400,
        'ASIACELL_EXPOSE_REQUIRED',
      );
    }
    if (!campaign.active) {
      throw httpError('This offer is not available', 403, 'CAMPAIGN_INACTIVE');
    }
  };

  const resolveAssignedVendor = async (campaign, vendorRaw) => {
    const ref = String(vendorRaw || '').trim();
    if (!ref) {
      throw httpError(
        `vendorId is required. Use /api/flow/asiacell/${campaign.id}/{vendorId}/js`,
        400,
        'VENDOR_REQUIRED',
      );
    }

    const vendorRepo = repoFactory(Vendor);
    let vendor = null;
    if (/^\d+$/.test(ref)) {
      vendor = await vendorRepo.findOne({ where: { id: Number(ref) } });
    }
    if (!vendor) {
      vendor = await vendorRepo.findOne({
        where: { code: ref, userId: campaign.userId },
      });
    }
    if (!vendor) {
      throw httpError('Vendor not found', 404, 'VENDOR_NOT_FOUND');
    }

    const tracking = await repoFactory(CampaignTracking).findOne({
      where: { campaignId: campaign.id, vendorId: vendor.id, active: true },
    });
    if (!tracking) {
      throw httpError(
        'Vendor is not assigned to this campaign',
        403,
        'VENDOR_NOT_ASSIGNED',
      );
    }

    return { vendor, tracking };
  };

  const loadConfig = async (campaignId) => {
    const apiConfig = await repoFactory(ApiConfig).findOne({
      where: { campaignId },
    });
    const parsed = safeParseJson(apiConfig?.otpConfigJson);
    return {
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
    };
  };

  const applyCapping = async (ctx) => {
    const cappingResult = await capping.evaluateCapping(ctx.campaign, {
      vendorId: ctx.vendor?.id || null,
      vid: ctx.vendor?.code || null,
    });
    if (!cappingResult?.isCapped) return ctx;

    if (
      cappingResult.action === 'fallback' &&
      cappingResult.targetCampaign
    ) {
      const target = cappingResult.targetCampaign;
      const mode = flowEngineService.normalizeMode(target.verificationMode);
      const flowConfig = flowEngineService.parseFlowConfig(target.flowConfig);
      if (
        target.active &&
        mode === 'ASIACELL_BEECELL' &&
        flowEngineService.isApiExposeFlow(flowConfig)
      ) {
        const vendorRaw = ctx.vendor?.id || ctx.vendor?.code;
        const { vendor, tracking } = await resolveAssignedVendor(target, vendorRaw);
        const config = await loadConfig(target.id);
        return { ...ctx, campaign: target, vendor, tracking, config };
      }
    }

    throw httpError(
      'Offer is stopped due to capping limit',
      403,
      'OFFER_STOPPED',
    );
  };

  const resolveContext = async (req) => {
    const campaignRaw = req?.params?.campaignId || pickInput(req, 'campaignId', 'campid');
    const campaignId = Number(campaignRaw);
    if (!Number.isFinite(campaignId) || campaignId <= 0) {
      throw httpError('Valid campaignId is required', 400, 'CAMPAIGN_ID_REQUIRED');
    }

    const campaign = await repoFactory(Campaign).findOne({
      where: { id: campaignId },
    });
    assertAsiacellApiExpose(campaign);

    const vendorRaw = req?.params?.vendorId || pickInput(req, 'vendorId', 'vid');
    const { vendor, tracking } = await resolveAssignedVendor(campaign, vendorRaw);
    const config = await loadConfig(campaign.id);

    return {
      campaign,
      vendor,
      tracking,
      config,
      clientIp: extractClientIp(req),
      requestId: req?.headers?.['x-request-id'] || randomUUID(),
    };
  };

  const ensureExposeVisit = async ({
    campaign,
    vendor,
    tracking,
    msisdn,
    clientIp,
    req,
  }) => {
    const visitRepo = repoFactory(Visit);
    const existingVisitId = pickInput(req, 'visitId');
    if (existingVisitId) {
      const existing = await visitRepo.findOne({
        where: { id: Number(existingVisitId), campaignId: campaign.id },
      });
      if (existing) return existing;
    }

    const clickId = String(pickInput(req, 'click_id', 'clickId', 'tid') || '').trim();
    const rcid = String(pickInput(req, 'rcid') || clickId || '').trim();
    const campid = String(pickInput(req, 'campid') || campaign.id).trim();

    if (clickId) {
      const byClick = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, clickId },
        order: { id: 'DESC' },
      });
      if (byClick) {
        if (msisdn && !byClick.phone) {
          await visitRepo.update({ id: byClick.id }, { phone: msisdn });
          byClick.phone = msisdn;
        }
        return byClick;
      }
    }

    const visit = visitRepo.create({
      campaignId: campaign.id,
      vendorId: vendor.id,
      phone: msisdn || null,
      clickId: clickId || null,
      rcid: rcid || null,
      campid: campid || null,
      trackingCampid: tracking?.trackingId || campaign.trackingId || null,
      ipAddress: clientIp || null,
      visitStatus: VisitStatus.PENDING,
    });
    const saved = await visitRepo.save(visit);

    await capping
      .incrementCampaignClickCount(campaign.id, campaign.cappingInterval, vendor.id)
      .catch(() => {});

    return saved;
  };

  const findLatestVisit = async ({ campaign, vendor, msisdn, req }) => {
    const visitRepo = repoFactory(Visit);
    const existingVisitId = pickInput(req, 'visitId');
    if (existingVisitId) {
      const byId = await visitRepo.findOne({
        where: { id: Number(existingVisitId), campaignId: campaign.id },
      });
      if (byId) return byId;
    }

    const clickId = String(pickInput(req, 'click_id', 'clickId', 'tid') || '').trim();
    if (clickId) {
      const byClick = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, clickId },
        order: { id: 'DESC' },
      });
      if (byClick) return byClick;
    }

    if (msisdn) {
      const byPhone = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, phone: msisdn },
        order: { id: 'DESC' },
      });
      if (byPhone) return byPhone;
    }

    return null;
  };

  return {
    async handleGetJs(req, res) {
      try {
        let ctx = await resolveContext(req);
        if (!pickInput(req, 'visitId')) {
          ctx = await applyCapping(ctx);
        }
        const { campaign, vendor, config, clientIp, requestId } = ctx;

        const result = await provider.getJs(config, { clientIp, requestId });

        await logOperator({
          campaignId: campaign.id,
          vendorId: vendor.id,
          callType: ApiCallType.ASIACELL_GET_JS,
          result,
          fallbackUrl: `${config.baseUrl}/api/v1/otp/js`,
        });
        await safeLog({
          campaignId: campaign.id,
          vendorId: vendor.id,
          callType: ApiCallType.ASIACELL_EXPOSE_JS_IN,
          requestUrl: req.originalUrl || `${config.baseUrl}/api/v1/otp/js`,
          requestBody: { clientIp, requestId, vendorId: vendor.id },
          responseStatus: result.status,
          responseBody: result.data || {
            success: result.success,
            trackerCode: result.trackerCode,
            trackerRequestId: result.trackerRequestId,
            hasScript: Boolean(result.script),
          },
          success: result.success,
          errorMessage: result.success ? null : 'Asiacell get JS failed',
          statusLabel: result.success ? 'SUCCESS' : 'FAILED',
        });

        return res.status(200).json({
          success: result.success,
          trackerCode: result.trackerCode,
          trackerRequestId: result.trackerRequestId,
          antiFrauduniqId: result.antiFrauduniqId,
          script: result.script,
        });
      } catch (err) {
        if (err?.requestUrl || err?.providerData) {
          await logOperator({
            callType: ApiCallType.ASIACELL_GET_JS,
            err,
          }).catch(() => {});
        }
        return res.status(err.statusCode || 502).json({
          success: false,
          error: err.code || 'PROVIDER_UNAVAILABLE',
          message: err.message,
        });
      }
    },

    async handleSendPin(req, res) {
      let ctx;
      try {
        ctx = await resolveContext(req);
        const msisdn = cleanPhone(pickInput(req, 'msisdn', 'phone'));
        const trackerRequestId = String(
          pickInput(req, 'trackerRequestId') || '',
        ).trim();
        // Preserve raw antiFrauduniqId — NEVER trim spaces
        const rawAntiFraud =
          req?.body?.antiFrauduniqId ?? req?.query?.antiFrauduniqId;
        const antiFrauduniqId =
          rawAntiFraud === undefined || rawAntiFraud === null
            ? ''
            : String(rawAntiFraud);

        if (!msisdn) {
          throw httpError('msisdn is required', 400, 'MSISDN_REQUIRED');
        }
        if (!trackerRequestId || !antiFrauduniqId) {
          throw httpError(
            'trackerRequestId and antiFrauduniqId are required',
            400,
            'VALIDATION_FAILED',
          );
        }

        ctx = await applyCapping(ctx);

        const visit = await ensureExposeVisit({
          campaign: ctx.campaign,
          vendor: ctx.vendor,
          tracking: ctx.tracking,
          msisdn,
          clientIp: ctx.clientIp,
          req,
        });

        const result = await provider.sendPin(ctx.config, {
          msisdn,
          trackerRequestId,
          antiFrauduniqId,
          clientIp: ctx.clientIp,
          requestId: ctx.requestId,
        });

        await logOperator({
          visit,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn,
          callType: ApiCallType.ASIACELL_SEND_PIN,
          result,
          fallbackUrl: `${ctx.config.baseUrl}/api/v1/otp/send-pin`,
        });
        await logVisit(visit.id, VisitEventType.OTP_SEND, {
          source: 'asiacell_beecell',
          phone: msisdn,
          success: result.success,
          message: result.message || null,
          pinRequestId: result.pinRequestId || null,
        });
        await safeLog({
          visitId: visit.id,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn,
          clickId: visit.clickId,
          rcid: visit.rcid,
          callType: ApiCallType.ASIACELL_EXPOSE_SEND_IN,
          requestUrl: req.originalUrl || `${ctx.config.baseUrl}/api/v1/otp/send-pin`,
          requestBody: {
            msisdn,
            trackerRequestId,
            clientIp: ctx.clientIp,
            requestId: ctx.requestId,
            vendorId: ctx.vendor.id,
          },
          responseStatus: result.status,
          responseBody: result.data || {
            success: result.success,
            message: result.message,
            pinRequestId: result.pinRequestId,
            hasScript: Boolean(result.script),
          },
          success: result.success,
          errorMessage: result.success ? null : result.message,
          statusLabel: result.success ? 'SUCCESS' : 'FAILED',
        });

        return res.status(200).json({
          success: result.success,
          message: result.message,
          pinRequestId: result.pinRequestId,
          script: result.script,
          visitId: visit.id,
        });
      } catch (err) {
        if (ctx && (err?.requestUrl || err?.providerData)) {
          await logOperator({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.ASIACELL_SEND_PIN,
            err,
            fallbackUrl: `${ctx.config.baseUrl}/api/v1/otp/send-pin`,
          });
        }
        if (ctx) {
          await safeLog({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.ASIACELL_EXPOSE_SEND_IN,
            requestUrl: req.originalUrl || `${ctx.config.baseUrl}/api/v1/otp/send-pin`,
            responseStatus: err.statusCode || 502,
            responseBody: err.providerData || { error: err.code, message: err.message },
            success: false,
            errorMessage: err.message,
            statusLabel: 'FAILED',
          });
        }
        return res.status(err.statusCode || 502).json({
          success: false,
          error: err.code || 'PROVIDER_UNAVAILABLE',
          message: err.message,
        });
      }
    },

    async handleVerifyPin(req, res) {
      let ctx;
      try {
        ctx = await resolveContext(req);
        const msisdn = cleanPhone(pickInput(req, 'msisdn', 'phone'));
        const pin = String(pickInput(req, 'pin', 'otp', 'code') || '').trim();
        const pinRequestId = String(pickInput(req, 'pinRequestId') || '').trim();

        if (!msisdn || !pin || !pinRequestId) {
          throw httpError(
            'msisdn, pin, and pinRequestId are required',
            400,
            'VALIDATION_FAILED',
          );
        }

        const visit =
          (await findLatestVisit({
            campaign: ctx.campaign,
            vendor: ctx.vendor,
            msisdn,
            req,
          })) ||
          (await ensureExposeVisit({
            campaign: ctx.campaign,
            vendor: ctx.vendor,
            tracking: ctx.tracking,
            msisdn,
            clientIp: ctx.clientIp,
            req,
          }));

        const result = await provider.verifyPin(ctx.config, {
          msisdn,
          pin,
          pinRequestId,
          clientIp: ctx.clientIp,
          requestId: ctx.requestId,
        });

        await logOperator({
          visit,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn,
          callType: ApiCallType.ASIACELL_VERIFY_PIN,
          result,
          fallbackUrl: `${ctx.config.baseUrl}/api/v1/otp/verify-pin`,
        });

        let held = false;
        let payoutPercent = 100;
        let postbackStatus = null;
        const alreadyVerified =
          visit.otpVerifiedAt != null ||
          visit.visitStatus === VisitStatus.SUCCESS ||
          visit.visitStatus === VisitStatus.SUBSCRIBED;

        if (result.success) {
          const trackingPayout =
            ctx.tracking?.payoutPercent != null && ctx.tracking.payoutPercent !== ''
              ? ctx.tracking.payoutPercent
              : 100;
          const decision = await approvalResolver({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            payoutPercent: trackingPayout,
            decisionKey: visit.clickId || String(visit.id),
          });
          held = Boolean(decision.held);
          payoutPercent = decision.payoutPercent;

          await repoFactory(Visit).update(
            { id: visit.id },
            { otpVerifiedAt: new Date(), visitStatus: VisitStatus.SUCCESS },
          );

          const queued = await postbackQueuer({
            visitId: visit.id,
            visit,
            msisdn,
            campaignId: ctx.campaign.id,
            trackingId: visit.trackingCampid || ctx.campaign.trackingId || '',
            vendorId: ctx.vendor.id,
            held,
            payoutPercent,
            seq: decision.seq,
          });
          postbackStatus = queued?.status || null;

          if (!held && !alreadyVerified) {
            await capping
              .incrementCampaignConversionCount(
                ctx.campaign.id,
                ctx.campaign.cappingInterval,
                ctx.vendor.id,
              )
              .catch(() => {});
          }
        }

        const clientSuccess = Boolean(result.success) && !held;
        const responseStatus = clientSuccess ? 200 : held ? 400 : 200;
        const clientPayload = held
          ? publicVerifyHold(visit)
          : {
              success: result.success,
              message: result.message,
              visitId: visit.id,
            };

        await logVisit(visit.id, VisitEventType.OTP_VERIFY, {
          source: 'asiacell_beecell',
          phone: msisdn,
          success: Boolean(result.success),
          held: result.success ? held : undefined,
          payoutPercent: result.success ? payoutPercent : undefined,
          clientResponse: held ? 'invalid_otp' : undefined,
          message: result.message || null,
        });
        await safeLog({
          visitId: visit.id,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn,
          clickId: visit.clickId,
          rcid: visit.rcid,
          callType: ApiCallType.ASIACELL_EXPOSE_VERIFY_IN,
          requestUrl:
            req.originalUrl || `${ctx.config.baseUrl}/api/v1/otp/verify-pin`,
          requestBody: {
            msisdn,
            pin,
            pinRequestId,
            clientIp: ctx.clientIp,
            requestId: ctx.requestId,
            vendorId: ctx.vendor.id,
          },
          responseStatus,
          responseBody: {
            ...clientPayload,
            ...(result.success ? { held, postbackStatus } : {}),
          },
          success: clientSuccess,
          errorMessage: clientSuccess
            ? null
            : held
              ? HELD_OTP_MESSAGE
              : result.message,
          statusLabel: held ? 'HELD' : clientSuccess ? 'SUCCESS' : 'FAILED',
        });

        return res.status(responseStatus).json(clientPayload);
      } catch (err) {
        if (ctx && (err?.requestUrl || err?.providerData)) {
          await logOperator({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.ASIACELL_VERIFY_PIN,
            err,
            fallbackUrl: `${ctx.config.baseUrl}/api/v1/otp/verify-pin`,
          });
        }
        if (ctx) {
          await safeLog({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.ASIACELL_EXPOSE_VERIFY_IN,
            requestUrl:
              req.originalUrl || `${ctx.config.baseUrl}/api/v1/otp/verify-pin`,
            responseStatus: err.statusCode || 502,
            responseBody: err.providerData || { error: err.code, message: err.message },
            success: false,
            errorMessage: err.message,
            statusLabel: 'FAILED',
          });
        }
        return res.status(err.statusCode || 502).json({
          success: false,
          error: err.code || 'PROVIDER_UNAVAILABLE',
          message: err.message,
        });
      }
    },

    async handleInfo(req, res) {
      let ctx;
      try {
        ctx = await resolveContext(req);
        const msisdn = cleanPhone(pickInput(req, 'msisdn', 'phone'));
        if (!msisdn) {
          throw httpError('msisdn is required', 400, 'MSISDN_REQUIRED');
        }

        const visit = await findLatestVisit({
          campaign: ctx.campaign,
          vendor: ctx.vendor,
          msisdn,
          req,
        });

        const result = await provider.getSubscriberInfo(ctx.config, {
          msisdn,
          serviceId: ctx.config.serviceId,
          clientIp: ctx.clientIp,
          requestId: ctx.requestId,
        });

        await logOperator({
          visit,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn: result.msisdn,
          callType: ApiCallType.CHECKSUB,
          result,
          fallbackUrl: `${ctx.config.baseUrl}/api/v1/subscribers/${result.msisdn}/info`,
          statusLabel: result.subscriberStatus || 'SUCCESS',
        });
        await safeLog({
          visitId: visit?.id || null,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor.id,
          msisdn: result.msisdn,
          clickId: visit?.clickId || null,
          rcid: visit?.rcid || null,
          callType: ApiCallType.CHECKSUB,
          requestUrl: req.originalUrl || null,
          requestBody: { serviceId: ctx.config.serviceId, vendorId: ctx.vendor.id },
          responseStatus: result.status,
          responseBody: result.data,
          success: true,
          statusLabel: result.subscriberStatus || 'SUCCESS',
        });

        if (result.isActive) {
          const dedupKey = `asiacell:confirmed:${visit?.id || result.msisdn}`;
          const acquired = await redis.setNx(dedupKey, '1', 86400 * 7);
          if (acquired !== false) {
            await postback
              .processOperatorCallback({
                msisdn: result.msisdn,
                click_id: visit?.clickId || undefined,
                status: 'ACTIVE',
                visitId: visit?.id,
                campaignId: ctx.campaign.id,
              })
              .catch((cbErr) => {
                console.warn(
                  '[AsiacellExpose] Confirm conversion warning:',
                  cbErr?.message,
                );
              });
          }
        }

        return res.status(200).json({
          msisdn: result.msisdn,
          status: result.subscriberStatus,
          isActive: result.isActive,
        });
      } catch (err) {
        if (ctx && (err?.requestUrl || err?.providerData)) {
          await logOperator({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.CHECKSUB,
            err,
          });
          await safeLog({
            campaignId: ctx.campaign.id,
            vendorId: ctx.vendor.id,
            msisdn: cleanPhone(pickInput(req, 'msisdn', 'phone')),
            callType: ApiCallType.CHECKSUB,
            requestUrl: req.originalUrl || null,
            responseStatus: err.statusCode || 502,
            responseBody: err.providerData || { error: err.code, message: err.message },
            success: false,
            errorMessage: err.message,
            statusLabel: 'FAILED',
          });
        }
        return res.status(err.statusCode || 502).json({
          success: false,
          error: err.code || 'PROVIDER_UNAVAILABLE',
          message: err.message,
        });
      }
    },
  };
};

export const asiacellBeecellExposeService = createAsiacellBeecellExposeService();
