import { getRepository } from '../../database/index.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { CampaignTracking } from '../../database/entities/campaign-tracking.entity.js';
import { Vendor } from '../../database/entities/vendor.entity.js';
import { Visit, VisitStatus } from '../../database/entities/visit.entity.js';
import { ApiCallType } from '../../database/entities/api-call-log.entity.js';
import { apiCallLogService } from './api-call-log.service.js';
import { orangeBfService, sameOrangeBfMsisdn } from './orange-bf.service.js';
import { flowEngineService } from './flow-engine.service.js';
import { cappingService } from '../campaigns/capping.service.js';
import { HELD_OTP_MESSAGE } from '../otp/helpers/payout.js';
import { mintClickId } from './helpers/click-id.js';

const httpError = (message, statusCode, code) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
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

const extractClientIp = (req) => {
  const forwarded = String(req?.headers?.['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  return forwarded || req?.socket?.remoteAddress || null;
};

const publicVerifySuccess = (result, visit) => ({
  success: true,
  status: result.status || 'SUCCESS',
  responseCode: result.responseCode ?? null,
  transactionId: result.transactionId || null,
  message: result.message || 'OTP validated successfully',
  visitId: visit?.id || undefined,
  clickId: visit?.clickId || undefined,
});

const publicVerifyHold = (visit) => ({
  success: false,
  status: 'OTP_MISMATCH',
  error: HELD_OTP_MESSAGE,
  message: HELD_OTP_MESSAGE,
  visitId: visit?.id || undefined,
  clickId: visit?.clickId || undefined,
});

export const createOrangeBfExposeService = ({
  repoFactory = getRepository,
  callLogger = apiCallLogService,
  orangeBf = orangeBfService,
  capping = cappingService,
} = {}) => {
  const safeLog = async (payload) => {
    try {
      const write = callLogger.record || callLogger.logCall;
      if (!write) return;
      await write.call(callLogger, payload);
    } catch (err) {
      console.warn('[OrangeBfExpose] Failed to write api_call_log:', err?.message);
    }
  };

  const assertOrangeBfApiExpose = (campaign) => {
    if (!campaign) {
      throw httpError('Campaign not found', 404, 'CAMPAIGN_NOT_FOUND');
    }
    const mode = flowEngineService.normalizeMode(campaign.verificationMode);
    const flowConfig = flowEngineService.parseFlowConfig(campaign.flowConfig);
    if (mode !== 'ORANGE_BF' || !flowEngineService.isApiExposeFlow(flowConfig)) {
      throw httpError(
        'This campaign does not expose Orange Burkina Faso APIs. Set Orange Burkina Faso → API expose in Subscription flow.',
        400,
        'ORANGE_BF_EXPOSE_REQUIRED',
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
        `vendorId is required. Use /api/flow/orange-bf/${campaign.id}/{vendorId}/otp/send`,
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
        mode === 'ORANGE_BF' &&
        flowEngineService.isApiExposeFlow(flowConfig)
      ) {
        const vendorRaw = ctx.vendor?.id || ctx.vendor?.code;
        const { vendor, tracking } = await resolveAssignedVendor(target, vendorRaw);
        return { ...ctx, campaign: target, vendor, tracking };
      }
    }

    throw httpError(
      'Offer is stopped due to capping limit',
      403,
      'OFFER_STOPPED',
    );
  };

  const resolveVendorScopedContext = async (req) => {
    const campaignRaw = req?.params?.campaignId || pickInput(req, 'campaignId');
    const campaignId = Number(campaignRaw);
    if (!Number.isFinite(campaignId) || campaignId <= 0) {
      throw httpError('Valid campaignId is required', 400, 'CAMPAIGN_ID_REQUIRED');
    }

    const campaign = await repoFactory(Campaign).findOne({
      where: { id: campaignId },
    });
    assertOrangeBfApiExpose(campaign);

    const vendorRaw = req?.params?.vendorId || pickInput(req, 'vendorId', 'vid');
    const { vendor, tracking } = await resolveAssignedVendor(campaign, vendorRaw);

    return applyCapping({
      campaign,
      vendor,
      tracking,
      clientIp: extractClientIp(req),
      vendorScoped: true,
    });
  };

  const authenticateLegacyVendorRequest = async (req) => {
    const campid =
      req.query.campid ||
      req.body?.campid ||
      req.query.campaign_id ||
      req.body?.campaign_id;

    if (!campid) {
      throw httpError('Campaign ID (campid) is required', 400, 'MISSING_CAMPAIGN');
    }

    const campaign = await repoFactory(Campaign).findOne({
      where: { id: parseInt(campid, 10) },
    });

    if (!campaign) {
      throw httpError('Campaign not found', 404, 'CAMPAIGN_NOT_FOUND');
    }

    let vendor = null;
    let tracking = null;
    const vendorRaw = String(
      req.query.vendorId ||
        req.body?.vendorId ||
        req.query.vid ||
        req.body?.vid ||
        '',
    ).trim();

    if (vendorRaw) {
      const resolved = await resolveAssignedVendor(campaign, vendorRaw);
      vendor = resolved.vendor;
      tracking = resolved.tracking;
    }

    return applyCapping({
      campaign,
      vendor,
      tracking,
      clientIp: extractClientIp(req),
      vendorScoped: false,
    });
  };

  const resolveContext = async (req) => {
    if (req?.params?.campaignId && req?.params?.vendorId) {
      return resolveVendorScopedContext(req);
    }
    return authenticateLegacyVendorRequest(req);
  };

  const assertVisitBinding = (visit, { campaign, vendor, msisdn }) => {
    if (!visit) return;
    if (Number(visit.campaignId) !== Number(campaign.id)) {
      throw httpError('visitId does not belong to this campaign', 400, 'VISIT_CAMPAIGN_MISMATCH');
    }
    if (vendor && visit.vendorId && Number(visit.vendorId) !== Number(vendor.id)) {
      throw httpError('visitId does not belong to this vendor', 400, 'VISIT_VENDOR_MISMATCH');
    }
    if (msisdn && visit.phone && !sameOrangeBfMsisdn(visit.phone, msisdn)) {
      throw httpError(
        'visitId does not belong to this MSISDN',
        400,
        'VISIT_MSISDN_MISMATCH',
      );
    }
  };

  const ensureVisitClickId = async (visitRepo, visit, req) => {
    if (!visit?.id) return visit;
    const vendorClickId = String(pickInput(req, 'click_id', 'clickId', 'tid') || '').trim();
    const vendorRcid = String(pickInput(req, 'rcid') || '').trim();
    const patch = {};
    if (!visit.clickId) {
      patch.clickId = vendorClickId || mintClickId();
    }
    if (!visit.rcid) {
      patch.rcid = vendorRcid || patch.clickId || visit.clickId;
    }
    if (Object.keys(patch).length) {
      await visitRepo.update({ id: visit.id }, patch);
      Object.assign(visit, patch);
    }
    return visit;
  };

  const ensureExposeVisit = async ({
    campaign,
    vendor,
    tracking,
    msisdn,
    clientIp,
    req,
  }) => {
    if (!vendor) return null;
    const visitRepo = repoFactory(Visit);
    const existingVisitId = pickInput(req, 'visitId');
    if (existingVisitId) {
      const existing = await visitRepo.findOne({
        where: { id: Number(existingVisitId), campaignId: campaign.id },
      });
      if (!existing) {
        throw httpError('visitId not found', 404, 'VISIT_NOT_FOUND');
      }
      assertVisitBinding(existing, { campaign, vendor, msisdn });
      const patch = {};
      if (msisdn && !existing.phone) patch.phone = msisdn;
      if (!existing.vendorId) patch.vendorId = vendor.id;
      if (Object.keys(patch).length) {
        await visitRepo.update({ id: existing.id }, patch);
        Object.assign(existing, patch);
      }
      return ensureVisitClickId(visitRepo, existing, req);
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
        if (msisdn && byClick.phone && !sameOrangeBfMsisdn(byClick.phone, msisdn)) {
          throw httpError(
            'click_id is already bound to a different MSISDN',
            400,
            'CLICK_MSISDN_MISMATCH',
          );
        }
        if (msisdn && !byClick.phone) {
          await visitRepo.update({ id: byClick.id }, { phone: msisdn });
          byClick.phone = msisdn;
        }
        return ensureVisitClickId(visitRepo, byClick, req);
      }
    }

    if (msisdn) {
      const byPhone = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, phone: msisdn },
        order: { id: 'DESC' },
      });
      if (byPhone) return ensureVisitClickId(visitRepo, byPhone, req);
    }

    const mintedClickId = clickId || mintClickId();
    const visit = visitRepo.create({
      campaignId: campaign.id,
      vendorId: vendor.id,
      phone: msisdn || null,
      clickId: mintedClickId,
      rcid: rcid || mintedClickId,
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
      if (!byId) {
        throw httpError('visitId not found', 404, 'VISIT_NOT_FOUND');
      }
      assertVisitBinding(byId, { campaign, vendor, msisdn });
      return ensureVisitClickId(visitRepo, byId, req);
    }

    if (!vendor) return null;

    const clickId = String(pickInput(req, 'click_id', 'clickId', 'tid') || '').trim();
    if (clickId) {
      const byClick = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, clickId },
        order: { id: 'DESC' },
      });
      if (byClick) {
        assertVisitBinding(byClick, { campaign, vendor, msisdn });
        return ensureVisitClickId(visitRepo, byClick, req);
      }
    }

    if (msisdn) {
      const byPhone = await visitRepo.findOne({
        where: { campaignId: campaign.id, vendorId: vendor.id, phone: msisdn },
        order: { id: 'DESC' },
      });
      if (byPhone) return ensureVisitClickId(visitRepo, byPhone, req);
    }

    return null;
  };

  const withVisit = (result, visit) => {
    if (!visit?.id) return result;
    return {
      ...result,
      visitId: visit.id,
      clickId: visit.clickId || undefined,
    };
  };

  return {
    handleCheckSub: async (req, res) => {
      const ctx = await resolveContext(req);
      const phone = pickInput(req, 'phone', 'msisdn');
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone / MSISDN is required' });
      }

      const msisdn = cleanPhone(phone);
      const visit = ctx.vendorScoped
        ? await ensureExposeVisit({
            campaign: ctx.campaign,
            vendor: ctx.vendor,
            tracking: ctx.tracking,
            msisdn,
            clientIp: ctx.clientIp,
            req,
          })
        : null;
      const visitId = visit?.id || pickInput(req, 'visitId');

      const result = await orangeBf.checkSub({
        phone,
        campaignId: ctx.campaign.id,
        visitId,
        vendorId: ctx.vendor?.id || null,
      });
      const payload = withVisit(result, visit);

      await safeLog({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: ctx.campaign.id,
        vendorId: ctx.vendor?.id || null,
        msisdn,
        callType: ApiCallType.ORANGE_BF_EXPOSE_CHECK_IN || 'orange_bf_expose_check_in',
        requestUrl: req.originalUrl,
        requestBody: JSON.stringify(req.body || req.query),
        responseStatus: result.success ? 200 : 400,
        responseBody: JSON.stringify(payload),
        success: result.success,
        errorMessage: result.success ? null : result.responseMessage || result.error,
        statusLabel: result.outcome || (result.success ? 'SUCCESS' : 'FAILED'),
      });

      return res.status(result.success ? 200 : 400).json(payload);
    },

    handleSendOtp: async (req, res) => {
      const ctx = await resolveContext(req);
      const phone = pickInput(req, 'phone', 'msisdn');
      const language = pickInput(req, 'language') || '_E';
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone / MSISDN is required' });
      }

      const msisdn = cleanPhone(phone);
      const visit = ctx.vendorScoped
        ? await ensureExposeVisit({
            campaign: ctx.campaign,
            vendor: ctx.vendor,
            tracking: ctx.tracking,
            msisdn,
            clientIp: ctx.clientIp,
            req,
          })
        : null;
      const visitId = visit?.id || pickInput(req, 'visitId');

      const result = await orangeBf.startOrCheckSub({
        phone,
        campaignId: ctx.campaign.id,
        visitId,
        vendorId: ctx.vendor?.id || null,
        language,
      });
      const payload = withVisit(result, visit);

      await safeLog({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: ctx.campaign.id,
        vendorId: ctx.vendor?.id || null,
        msisdn,
        callType: ApiCallType.ORANGE_BF_EXPOSE_SEND_IN || 'orange_bf_expose_send_in',
        requestUrl: req.originalUrl,
        requestBody: JSON.stringify(req.body || req.query),
        responseStatus: result.success ? 200 : 400,
        responseBody: JSON.stringify(payload),
        success: result.success,
        errorMessage: result.success ? null : result.error || result.message,
        statusLabel: result.status || (result.success ? 'OTP_SENT' : 'FAILED'),
      });

      return res.status(result.success ? 200 : 400).json(payload);
    },

    handleVerifyOtp: async (req, res) => {
      const ctx = await resolveContext(req);
      const phone = pickInput(req, 'phone', 'msisdn');
      const otp = pickInput(req, 'otp', 'pin');
      if (!phone || !otp) {
        return res.status(400).json({ success: false, error: 'Phone and OTP are required' });
      }

      const msisdn = cleanPhone(phone);
      const visit = ctx.vendorScoped
        ? (await findLatestVisit({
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
          }))
        : null;
      const visitId = visit?.id || pickInput(req, 'visitId');

      if (ctx.vendorScoped && (!visit?.id || !ctx.vendor?.id)) {
        return res.status(400).json({
          success: false,
          error: 'A visit bound to this vendor and MSISDN is required',
        });
      }

      const result = await orangeBf.verifyOtp({
        phone,
        otp,
        campaignId: ctx.campaign.id,
        visitId,
        vendorId: ctx.vendor?.id || visit?.vendorId || null,
        notifyVendor: false,
      });

      if (!result.success) {
        const failPayload = withVisit(
          {
            success: false,
            status: result.status,
            responseCode: result.responseCode ?? null,
            error: result.error || result.message || 'OTP validation failed',
            transactionId: result.transactionId || null,
          },
          visit,
        );
        await safeLog({
          visitId: visitId ? parseInt(visitId, 10) : null,
          campaignId: ctx.campaign.id,
          vendorId: ctx.vendor?.id || null,
          msisdn,
          callType: ApiCallType.ORANGE_BF_EXPOSE_VERIFY_IN || 'orange_bf_expose_verify_in',
          requestUrl: req.originalUrl,
          requestBody: JSON.stringify(req.body || req.query),
          responseStatus: 400,
          responseBody: JSON.stringify(failPayload),
          success: false,
          errorMessage: failPayload.error,
          statusLabel: result.status || 'FAILED',
        });
        return res.status(400).json(failPayload);
      }

      const shownToVendor = !result.payoutHeld;
      if (visit?.id) {
        await repoFactory(Visit)
          .update(
            { id: visit.id },
            {
              phone: msisdn,
              otpVerifiedAt: new Date(),
              visitStatus: VisitStatus.SUCCESS,
            },
          )
          .catch(() => {});
      }

      const settled = await orangeBf.settleVendorConversion({
        campaignId: ctx.campaign.id,
        visitId,
        vendorId: ctx.vendor?.id || visit?.vendorId || null,
        phone: msisdn,
        shownToVendor,
      });

      if (shownToVendor && visit?.id && ctx.vendor?.id) {
        await capping
          .incrementCampaignConversionCount(
            ctx.campaign.id,
            ctx.campaign.cappingInterval,
            ctx.vendor.id,
          )
          .catch(() => {});
      }

      const payload = shownToVendor
        ? publicVerifySuccess(result, visit)
        : publicVerifyHold(visit);

      await safeLog({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: ctx.campaign.id,
        vendorId: ctx.vendor?.id || null,
        msisdn,
        callType: ApiCallType.ORANGE_BF_EXPOSE_VERIFY_IN || 'orange_bf_expose_verify_in',
        requestUrl: req.originalUrl,
        requestBody: JSON.stringify(req.body || req.query),
        responseStatus: shownToVendor ? 200 : 400,
        responseBody: JSON.stringify({
          ...payload,
          held: !shownToVendor,
          postbackStatus: settled?.status || null,
        }),
        success: shownToVendor,
        errorMessage: shownToVendor ? null : HELD_OTP_MESSAGE,
        statusLabel: shownToVendor ? 'SUCCESS' : 'HELD',
      });

      return res.status(shownToVendor ? 200 : 400).json(payload);
    },

    handleUnsubscribe: async (req, res) => {
      const ctx = await resolveContext(req);
      const phone = pickInput(req, 'phone', 'msisdn');
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone / MSISDN is required' });
      }

      const msisdn = cleanPhone(phone);
      const visit = ctx.vendorScoped
        ? await findLatestVisit({
            campaign: ctx.campaign,
            vendor: ctx.vendor,
            msisdn,
            req,
          })
        : null;
      const visitId = visit?.id || pickInput(req, 'visitId');

      const result = await orangeBf.unsubscribe({
        phone,
        campaignId: ctx.campaign.id,
        visitId,
        vendorId: ctx.vendor?.id || null,
      });
      const payload = withVisit(result, visit);

      await safeLog({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: ctx.campaign.id,
        vendorId: ctx.vendor?.id || null,
        msisdn,
        callType: ApiCallType.ORANGE_BF_EXPOSE_UNSUB_IN || 'orange_bf_expose_unsub_in',
        requestUrl: req.originalUrl,
        requestBody: JSON.stringify(req.body || req.query),
        responseStatus: result.success ? 200 : 400,
        responseBody: JSON.stringify(payload),
        success: result.success,
        errorMessage: result.success ? null : result.responseMessage || result.error,
        statusLabel: result.outcome || (result.success ? 'SUCCESS' : 'FAILED'),
      });

      return res.status(result.success ? 200 : 400).json(payload);
    },
  };
};

export const orangeBfExposeService = createOrangeBfExposeService();
