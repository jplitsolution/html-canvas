import { getRepository } from '../../database/index.js';
import { mintClickId } from '../flow/helpers/click-id.js';
import { ApiConfig } from '../../database/entities/api-config.entity.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { CampaignTracking } from '../../database/entities/campaign-tracking.entity.js';
import { Vendor } from '../../database/entities/vendor.entity.js';
import { Visit, VisitStatus } from '../../database/entities/visit.entity.js';
import { VisitEvent, VisitEventType } from '../../database/entities/visit-event.entity.js';
import { ApiCallType } from '../../database/entities/api-call-log.entity.js';
import {
  CampaignPageType,
  pageTypeForSubscriptionStatus,
} from '../../database/entities/campaign-page.entity.js';
import { smsProviderManager } from './providers/sms-provider.manager.js';
import { redisService } from '../../common/services/redis.service.js';
import { apiCallLogService } from '../flow/api-call-log.service.js';
import { orangeBfService } from '../flow/orange-bf.service.js';
import { universeDcbService } from '../flow/universe-dcb.service.js';
import { flowEngineService } from '../flow/flow-engine.service.js';
import { searchService } from '../search/search.service.js';
import { cappingService } from '../campaigns/capping.service.js';
import { HELD_OTP_MESSAGE, parsePayoutPercent } from './helpers/payout.js';
import { resolveApprovalHold } from './helpers/approval-control.js';
import { partnerApiService } from '../flow/partner-api.service.js';
import { queueExposeConversionPostback } from '../partners/helpers/expose-postback.js';
import {
  exposeVisitStatusPatch,
  isAlreadySubscribedText,
  isTerminalExposeVisit,
} from './helpers/expose-visit.js';
import { resolveAssignedVendor as resolveAssignedVendorShared } from './helpers/otp-vendor.js';
import { filledTrackingValue } from '../flow/helpers/placeholder-macro.js';

const visitPartnerTracking = (visit) => {
  const campid = filledTrackingValue(visit?.campid);
  const rcid = filledTrackingValue(visit?.rcid);
  const clickId = filledTrackingValue(visit?.clickId);
  const trackingCampid = filledTrackingValue(visit?.trackingCampid);
  return {
    campid,
    rcid,
    clickId,
    click_id: rcid || clickId,
    trackingCampid,
    tracking_campid: trackingCampid,
  };
};

/**
 * Pre-OTP checksub (OTP_ONLY / BOTH / partner flows).
 * - No subscriptionApi → skip (return null)
 * - Has subscriptionApi → always call (drives next page when already subscribed)
 * - Call/network/partner failure → soft-continue; do NOT block OTP send
 * - Success + active/rule hit → return redirect (skip OTP)
 * - Success + new/inactive → continue to OTP send
 */
async function checksubBeforePartnerOtp(apiConfig, { phone, visitId, campaign }) {
  const checksubUrl = String(apiConfig?.subscriptionApi || '').trim();
  if (!checksubUrl || !phone) return null;

  const country = campaign?.country?.code || campaign?.country || '';
  const operator = campaign?.operator?.code || campaign?.operator || '';
  let subCheck;
  try {
    subCheck = await partnerApiService.checkSubscription(apiConfig, {
      phone,
      visitId,
      campaignId: campaign?.id,
      country: typeof country === 'string' ? country : '',
      operator: typeof operator === 'string' ? operator : '',
      serviceId: campaign?.serviceId,
      bypassCache: true,
    });
  } catch (err) {
    console.warn(
      `[otp] checksub failed (continuing to OTP send): ${err?.message || err}`,
    );
    return { ran: true, continue: true, status: 'FAILED', softFail: true };
  }

  // Partner down / bad response — still send OTP; do not stop the funnel.
  if (!subCheck || subCheck.status === 'failed') {
    console.warn(
      `[otp] checksub returned failed (continuing to OTP send): ${
        subCheck?.errorMessage || 'unknown'
      }`,
    );
    return { ran: true, continue: true, status: 'FAILED', softFail: true };
  }

  if (subCheck.go === 'continue') {
    return { ran: true, continue: true, status: String(subCheck.status || 'NEW').toUpperCase() };
  }

  if (subCheck.go === 'external' && subCheck.url) {
    return {
      ran: true,
      status: String(subCheck.status || 'ACTIVE').toUpperCase(),
      forwardUrl: subCheck.url,
      nextPage: null,
      message: 'Already subscribed',
    };
  }

  if (subCheck.go === 'page' && subCheck.page) {
    return {
      ran: true,
      status: String(subCheck.status || subCheck.page).toUpperCase(),
      forwardUrl: null,
      nextPage: subCheck.page,
      message: 'Already subscribed',
    };
  }

  const mapped = pageTypeForSubscriptionStatus(subCheck.status, subCheck.isActive);
  if (!subCheck.isActive && !subCheck.shouldSkipSubscribe && !mapped) {
    return { ran: true, continue: true, status: String(subCheck.status || 'NEW').toUpperCase() };
  }

  return {
    ran: true,
    status: String(subCheck.status || 'ACTIVE').toUpperCase(),
    forwardUrl: null,
    nextPage: mapped || CampaignPageType.THANKYOU,
    message: 'Already subscribed',
  };
}

/**
 * Partner-API OTP only.
 * We do NOT generate/store OTP codes (no Twilio, no otp_requests table).
 * Partner send/verify APIs own the OTP; we only mark the visit as verified.
 */
export const createOtpService = () => {
  const getApiConfigRepo = () => getRepository(ApiConfig);
  const getCampaignRepo = () => getRepository(Campaign);
  const getTrackingRepo = () => getRepository(CampaignTracking);
  const getVendorRepo = () => getRepository(Vendor);
  const getVisitRepo = () => getRepository(Visit);
  const getVisitEventRepo = () => getRepository(VisitEvent);

  const pendingKey = (visitId, phone) =>
    `otp:pending:${visitId || 'none'}:${String(phone).trim()}`;

  const exposePendingKey = (campaignId, vendorId, phone) =>
    `otp:pending:expose:${campaignId}:${vendorId || 'none'}:${String(phone).trim()}`;

  const serializeInboundBody = (body) => {
    if (body == null) return null;
    try {
      return typeof body === 'string' ? body : JSON.stringify(body);
    } catch {
      return String(body);
    }
  };

  const assertApiExposeCampaign = (campaign) => {
    if (!campaign) {
      const err = new Error('Campaign not found');
      err.statusCode = 404;
      throw err;
    }
    const mode =
      flowEngineService.normalizeMode(campaign.verificationMode) || 'BOTH';
    const flowConfig = flowEngineService.parseFlowConfig(campaign.flowConfig);
    if (mode !== 'OTP_ONLY' || !flowEngineService.isApiExposeFlow(flowConfig)) {
      const err = new Error(
        'This campaign does not expose OTP APIs. Set OTP only → API expose in Subscription flow.',
      );
      err.statusCode = 400;
      throw err;
    }
  };

  const logInboundExpose = async ({
    callType,
    visit,
    campaignId,
    phone,
    requestUrl,
    requestBody,
    responseStatus,
    responseBody,
    success,
    errorMessage,
    statusLabel,
  }) => {
    try {
      await apiCallLogService.record({
        visitId: visit?.id || null,
        campaignId: campaignId || visit?.campaignId || null,
        msisdn: phone,
        rcid: visit?.rcid || null,
        clickId: visit?.clickId || null,
        callType,
        requestUrl,
        requestBody,
        responseStatus: responseStatus ?? null,
        responseBody: serializeBody(responseBody),
        success: Boolean(success),
        errorMessage: success ? null : errorMessage || null,
        statusLabel: statusLabel || (success ? 'SUCCESS' : 'FAILED'),
      });
    } catch (err) {
      console.warn(`OTP expose inbound log failed: ${err.message}`);
    }
  };

  const missingVendorError = (campaignId) => {
    const err = new Error(
      `vendorId is required. Use GET/POST /api/otp/${campaignId}/{vendorId}/send and /verify`,
    );
    err.statusCode = 400;
    return err;
  };

  const resolveAssignedVendor = (campaign, vendorRaw) =>
    resolveAssignedVendorShared({
      campaign,
      vendorRaw,
      getVendorRepo,
      getTrackingRepo,
      missingVendorError,
    });

  const resolveExposePayoutHold = async (
    campaignId,
    vendorId,
    payoutPercentRaw,
    decisionKey,
  ) =>
    resolveApprovalHold({
      campaignId,
      vendorId,
      payoutPercent: payoutPercentRaw,
      decisionKey,
    });

  /** Digits-only MSISDN so 88889 / "88889 " always match the same session. */
  const normalizeMsisdn = (phone) => String(phone || '').replace(/\D/g, '');

  /**
   * One session per campaign + vendor + MSISDN for API-expose.
   */
  const ensureExposeVisit = async ({
    campaign,
    phone,
    clientIp,
    landingUrl,
    visitStatus,
    vendorId,
    userAgent,
    customClickId,
  }) => {
    const cId = campaign.id;
    const msisdn = normalizeMsisdn(phone);
    if (!msisdn) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    const vid = Number(vendorId) || null;
    const where = { campaignId: cId, phone: msisdn };
    if (vid) where.vendorId = vid;

    const existing = await getVisitRepo().findOne({
      where,
      order: { id: 'DESC' },
    });

    if (existing) {
      const patch = {
        phone: msisdn,
        landingUrl: landingUrl || existing.landingUrl,
        updatedAt: new Date(),
      };
      if (clientIp) {
        patch.ipAddress = String(clientIp).split(',')[0].trim();
      }
      if (userAgent && !existing.userAgent) {
        patch.userAgent = userAgent;
      }
      const nextStatus = exposeVisitStatusPatch(existing, visitStatus);
      if (nextStatus) {
        patch.visitStatus = nextStatus;
      }
      if (vid && !existing.vendorId) {
        patch.vendorId = vid;
      }
      await getVisitRepo().update({ id: existing.id }, patch);
      return { ...existing, ...patch, id: existing.id };
    }

    const clickId = customClickId || mintClickId();
    const visit = getVisitRepo().create({
      campaignId: cId,
      vendorId: vid,
      phone: msisdn,
      country: campaign.country || null,
      operator: campaign.operator || null,
      ipAddress: clientIp ? String(clientIp).split(',')[0].trim() : null,
      userAgent: userAgent || null,
      landingUrl: landingUrl || null,
      clickId,
      pageType: CampaignPageType.OTP,
      visitStatus: visitStatus || VisitStatus.OTP_SHOWN,
    });
    const saved = await getVisitRepo().save(visit);

    await logOtpEvent(saved.id, VisitEventType.VISIT, {
      source: 'otp_expose',
      campaignId: cId,
      vendorId: vid,
      msisdn,
      landingUrl: landingUrl || null,
    });

    try {
      void searchService.indexEvent({
        campaignId: cId,
        visitId: saved.id,
        vendorId: vid,
        clickId,
        phone: msisdn,
        phoneMasked: msisdn,
        eventType: VisitEventType.VISIT,
        status: visitStatus || VisitStatus.OTP_SHOWN,
        pageType: CampaignPageType.OTP,
        ip: saved.ipAddress,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // swallow
    }

    return saved;
  };

  const getCampaignFromInput = async (campaignId, visitId) => {
    let cId = campaignId ? parseInt(campaignId, 10) : undefined;
    if (!cId && visitId) {
      const visit = await getVisitRepo().findOne({
        where: { id: parseInt(visitId, 10) },
      });
      if (visit) cId = visit.campaignId;
    }
    if (!cId) return null;
    return getCampaignRepo().findOne({ where: { id: cId } });
  };

  const getApiConfigForCampaign = async (campaignId) => {
    if (!campaignId) return null;
    return getApiConfigRepo().findOne({ where: { campaignId } });
  };

  const loadVisit = async (visitId) => {
    if (!visitId) return null;
    return getVisitRepo().findOne({ where: { id: parseInt(visitId, 10) } });
  };

  const logOtpEvent = async (visitId, eventType, metadata) => {
    if (!visitId) return;
    try {
      const eventEntity = getVisitEventRepo().create({
        visitId: parseInt(visitId, 10),
        eventType,
        metadata,
      });
      await getVisitEventRepo().insert(eventEntity);
      try {
        void searchService.indexEvent({
          visitId: parseInt(visitId, 10),
          campaignId: metadata?.campaignId || null,
          vendorId: metadata?.vendorId || null,
          phone: metadata?.msisdn || metadata?.phone || null,
          phoneMasked: metadata?.msisdn || metadata?.phone || null,
          eventType,
          status: metadata?.held
            ? 'HELD'
            : metadata?.alreadySubscribed
              ? 'ALREADY_SUBSCRIBED'
              : metadata?.success === false
                ? 'FAILED'
                : metadata?.success
                  ? 'SUCCESS'
                  : null,
          requestUrl: metadata?.partnerUrl || metadata?.inboundUrl || null,
          responseStatus: metadata?.httpStatus ?? null,
          success: metadata?.success,
          timestamp: new Date().toISOString(),
        });
      } catch {
        // swallow ES
      }
    } catch (err) {
      console.warn(`Failed to log OTP event: ${err.message}`);
    }
  };

  const serializeBody = (data) => {
    if (data == null) return null;
    try {
      return typeof data === 'string' ? data : JSON.stringify(data);
    } catch {
      return String(data);
    }
  };

  /** Persist partner OTP HTTP to api_call_logs (Campaign Logs API tab). */
  const logOtpApiCall = async ({
    callType,
    visit,
    campaignId,
    phone,
    result,
    statusLabel,
  }) => {
    try {
      await apiCallLogService.record({
        visitId: visit?.id || null,
        campaignId: campaignId || visit?.campaignId || null,
        msisdn: phone,
        rcid: visit?.rcid || null,
        clickId: visit?.clickId || null,
        callType,
        requestUrl: result?.requestUrl || null,
        requestBody: result?.requestBody || null,
        responseStatus: result?.httpStatus ?? null,
        responseBody: serializeBody(result?.rawResponse),
        success: Boolean(result?.success),
        errorMessage: result?.success ? null : result?.error || null,
        statusLabel:
          statusLabel || (result?.success ? 'SUCCESS' : 'FAILED'),
      });
    } catch (err) {
      console.warn(`OTP api_call_logs write failed: ${err.message}`);
    }
  };

  const isRateLimited = async (ip, visitId) => {
    const key = ip ? `ratelimit:ip:${ip}` : visitId ? `ratelimit:visit:${visitId}` : null;
    if (!key) return false;
    const count = await redisService.incr(key, 60);
    if (count > 5) {
      if (visitId) {
        await logOtpEvent(visitId, VisitEventType.RATE_LIMIT_HIT, { ip, count });
      }
      return true;
    }
    return false;
  };

  const isBruteForceAttempt = async (ip, visitId) => {
    const key = ip ? `bruteforce:ip:${ip}` : visitId ? `bruteforce:visit:${visitId}` : null;
    if (!key) return false;
    const count = await redisService.incr(key, 600);
    if (count > 10) {
      if (visitId) {
        await logOtpEvent(visitId, VisitEventType.BRUTE_FORCE_ATTEMPT, {
          ip,
          count,
        });
      }
      return true;
    }
    return false;
  };

  const sendOtp = async (sendOtpDto, clientIp) => {
    const { phone, campaignId, visitId, pack } = sendOtpDto;

    if (!phone || !String(phone).trim()) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    if (await isRateLimited(clientIp, visitId)) {
      const err = new Error(
        'Too many requests. Please wait a minute before requesting another OTP.',
      );
      err.statusCode = 429;
      throw err;
    }

    const visit = await loadVisit(visitId);
    const campaign = await getCampaignFromInput(campaignId, visitId);

    if (flowEngineService.normalizeMode(campaign?.verificationMode) === 'ORANGE_BF') {
      const result = await orangeBfService.startOrCheckSub({
        phone: String(phone).trim(),
        campaignId: campaign?.id,
        visitId,
        vendorId: visit?.vendorId,
      });
      if (!result.success) {
        const err = new Error(result.error || result.message || 'Failed to send OTP');
        err.statusCode = 400;
        throw err;
      }
      if (visitId) {
        try {
          await getVisitRepo().update(
            { id: parseInt(visitId, 10) },
            { phone: String(phone).trim(), otpVerifiedAt: null },
          );
        } catch {
          // swallow
        }
      }
      return {
        message: result.message || 'OTP sent successfully',
        phone: String(phone).trim(),
        provider: 'orange_bf',
        remoteVerify: true,
        responseCode: result.responseCode ?? null,
        transactionId: result.transactionId || null,
        isSubscribed: Boolean(result.isSubscribed),
        status: result.status,
        forwardUrl: result.forwardUrl,
      };
    }

    const apiConfig = await getApiConfigForCampaign(campaign?.id);
    const checksubResult = await checksubBeforePartnerOtp(apiConfig, {
      phone: String(phone).trim(),
      visitId,
      campaign,
    });
    // Already subscribed / rule redirect — do not send OTP.
    if (checksubResult && !checksubResult.continue) {
      return {
        message: checksubResult.message,
        phone: String(phone).trim(),
        provider: 'partner',
        remoteVerify: true,
        isSubscribed: true,
        status: checksubResult.status,
        forwardUrl: checksubResult.forwardUrl || null,
        nextPage: checksubResult.nextPage || null,
        otpSkipped: true,
        checksubRan: true,
      };
    }

    const { providerConfig, provider } = smsProviderManager.getProvider(apiConfig);

    if (!(providerConfig.sendUrl || providerConfig.send_url || providerConfig.url)) {
      const err = new Error(
        'Partner OTP send URL is not configured. Set it in Campaign API settings.',
      );
      err.statusCode = 400;
      throw err;
    }

    const context = {
      campaignId: campaign?.id,
      campaignName: campaign?.name || '',
      visitId: visitId ? parseInt(visitId, 10) : undefined,
      pack: pack || 'daily',
      ...visitPartnerTracking(visit),
    };

    const sendResult = await provider.sendOtp(
      String(phone).trim(),
      '',
      providerConfig,
      context,
    );

    await logOtpApiCall({
      callType: ApiCallType.OTP_SEND,
      visit,
      campaignId: campaign?.id,
      phone: String(phone).trim(),
      result: sendResult,
    });

    if (visitId) {
      await logOtpEvent(visitId, VisitEventType.OTP_SEND, {
        phone: String(phone).trim(),
        campaignId: campaign?.id,
        provider: 'partner',
        responseCode: sendResult?.responseCode ?? null,
        success: Boolean(sendResult?.success),
        error: sendResult?.success ? undefined : sendResult?.error,
      });
    }

    if (!sendResult?.success) {
      const err = new Error(sendResult?.error || 'Failed to send OTP');
      err.statusCode = 502;
      throw err;
    }

    // Remember partner txn id briefly (for partners that need it on verify)
    if (visitId && sendResult.providerRequestId) {
      await redisService.set(
        pendingKey(visitId, phone),
        {
          providerRequestId: sendResult.providerRequestId,
          phone: String(phone).trim(),
        },
        15 * 60,
      );
    }

    if (visitId) {
      try {
        await getVisitRepo().update(
          { id: parseInt(visitId, 10) },
          { phone: String(phone).trim(), otpVerifiedAt: null },
        );
      } catch {
        // swallow
      }
    }

    return {
      message: sendResult.message || 'OTP sent successfully',
      phone: String(phone).trim(),
      provider: 'partner',
      remoteVerify: true,
      responseCode: sendResult.responseCode ?? null,
      providerRequestId: sendResult.providerRequestId || null,
      checksubRan: Boolean(checksubResult?.ran),
      checksubStatus: checksubResult?.status || null,
    };
  };

  const verifyOtp = async (verifyOtpDto, clientIp) => {
    const phone = verifyOtpDto.phone;
    const otpCode = verifyOtpDto.otpCode || verifyOtpDto.otp;
    const visitId = verifyOtpDto.visitId;
    const campaignId = verifyOtpDto.campaignId;

    if (!phone || !String(phone).trim()) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    if (!otpCode || !String(otpCode).trim()) {
      const err = new Error('OTP code is required');
      err.statusCode = 400;
      throw err;
    }

    if (await isBruteForceAttempt(clientIp, visitId)) {
      const err = new Error(
        'Too many failed verification attempts. Please try again later.',
      );
      err.statusCode = 429;
      throw err;
    }

    const visit = await loadVisit(visitId);
    const campaign = await getCampaignFromInput(campaignId, visitId);

    if (flowEngineService.normalizeMode(campaign?.verificationMode) === 'ORANGE_BF') {
      const result = await orangeBfService.verifyOtp({
        phone: String(phone).trim(),
        otp: String(otpCode).trim(),
        campaignId: campaign?.id,
        visitId,
        vendorId: visit?.vendorId,
      });
      if (!result.success) {
        const err = new Error(result.error || result.message || 'OTP verification failed');
        err.statusCode = 400;
        throw err;
      }
      if (visitId) {
        try {
          await getVisitRepo().update(
            { id: parseInt(visitId, 10) },
            { phone: String(phone).trim(), otpVerifiedAt: new Date() },
          );
        } catch (_) {
          // swallow
        }
      }
      return {
        message: result.message || 'OTP verified successfully',
        phone: String(phone).trim(),
        provider: 'orange_bf',
        responseCode: result.responseCode ?? null,
        transactionId: result.transactionId || null,
        forwardUrl: result.forwardUrl,
        postbackStatus: result.postbackStatus,
        verified: true,
      };
    }

    const apiConfig = await getApiConfigForCampaign(campaign?.id);
    const { providerConfig, provider } = smsProviderManager.getProvider(apiConfig);

    if (!(providerConfig.verifyUrl || providerConfig.verify_url)) {
      const err = new Error(
        'Partner OTP verify URL is not configured. Set it in Campaign API settings.',
      );
      err.statusCode = 400;
      throw err;
    }

    let providerRequestId = '';
    if (visitId) {
      const pending = await redisService.get(pendingKey(visitId, phone));
      if (pending?.providerRequestId) {
        providerRequestId = pending.providerRequestId;
      }
    }

    const verifyResult = await provider.verifyOtp(
      String(phone).trim(),
      String(otpCode).trim(),
      providerRequestId,
      providerConfig,
      {
        campaignId: campaign?.id,
        visitId: visitId ? parseInt(visitId, 10) : undefined,
        ...visitPartnerTracking(visit),
      },
    );

    await logOtpApiCall({
      callType: ApiCallType.OTP_VERIFY,
      visit,
      campaignId: campaign?.id,
      phone: String(phone).trim(),
      result: verifyResult,
    });

    if (visitId) {
      await logOtpEvent(visitId, VisitEventType.OTP_VERIFY, {
        phone: String(phone).trim(),
        status: verifyResult?.success ? 'verified' : 'failed',
        provider: 'partner',
        responseCode: verifyResult?.responseCode ?? null,
        success: Boolean(verifyResult?.success),
        error: verifyResult?.success ? undefined : verifyResult?.error,
      });
    }

    if (!verifyResult?.success) {
      const err = new Error(verifyResult?.error || 'OTP verification failed');
      err.statusCode = 400;
      throw err;
    }

    if (visitId) {
      const vId = parseInt(visitId, 10);
      await getVisitRepo().update(
        { id: vId },
        {
          phone: String(phone).trim(),
          otpVerifiedAt: new Date(),
        },
      );
      await redisService.del(pendingKey(visitId, phone));
    }

    return {
      message: verifyResult.message || 'OTP verified successfully',
      phone: String(phone).trim(),
      verified: true,
      responseCode: verifyResult.responseCode ?? null,
    };
  };

  /**
   * Vendor-scoped Checksub / Subscriber lookup endpoint.
   * Calls partner checksub (lookup) and returns subscriber status (ACTIVE / INACTIVE).
   */
  const exposeChecksub = async (
    { campaignId, vendorId, phone, ip, ua, txid },
    clientIp,
    meta = {},
  ) => {
    const cId = parseInt(campaignId, 10);
    if (!cId) {
      const err = new Error('campaignId is required');
      err.statusCode = 400;
      throw err;
    }
    if (!phone || !String(phone).trim()) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    const msisdn = normalizeMsisdn(phone);
    if (!msisdn) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    const inboundUrl =
      meta.requestUrl || `/api/otp/${cId}/${vendorId || '{vendorId}'}/checksub`;
    const inboundBody = serializeInboundBody({
      msisdn,
      vendorId: vendorId || null,
      txid: txid || null,
    });

    const campaign = await getCampaignRepo().findOne({ where: { id: cId } });
    try {
      assertApiExposeCampaign(campaign);
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.CHECKSUB,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    // Evaluate capping & vendor assignment
    let activeCampaign = campaign;
    let activeCId = cId;
    const cappingResult = await cappingService.evaluateCapping(campaign, {
      vendorId,
    });

    if (cappingResult.isCapped) {
      if (
        cappingResult.action === 'fallback' &&
        cappingResult.targetCampaign
      ) {
        activeCampaign = cappingResult.targetCampaign;
        activeCId = activeCampaign.id;
      } else {
        const stoppedMsg = 'Offer is stopped due to capping limit';
        await logInboundExpose({
          callType: ApiCallType.CHECKSUB,
          campaignId: cId,
          phone: msisdn,
          requestUrl: inboundUrl,
          requestBody: inboundBody,
          responseStatus: 403,
          success: false,
          errorMessage: stoppedMsg,
          statusLabel: 'OFFER_STOPPED',
        });
        const err = new Error(stoppedMsg);
        err.statusCode = 403;
        err.code = 'OFFER_STOPPED';
        throw err;
      }
    }

    let vendor;
    try {
      ({ vendor } = await resolveAssignedVendor(activeCampaign, vendorId));
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.CHECKSUB,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    const finalIp = ip
      ? String(ip).split(',')[0].trim()
      : clientIp
        ? String(clientIp).split(',')[0].trim()
        : '';
    const finalUa = ua || '';

    const visit = await ensureExposeVisit({
      campaign: activeCampaign,
      phone: msisdn,
      clientIp: finalIp,
      userAgent: finalUa,
      customClickId: txid || null,
      landingUrl: inboundUrl,
      visitStatus: VisitStatus.VISIT,
      vendorId: vendor.id,
    });

    await cappingService.incrementCampaignClickCount(
      activeCId,
      activeCampaign.cappingInterval,
      vendor.id,
    );

    const finalTxid = txid || visit.clickId || String(visit.id);
    const apiConfig = await getApiConfigForCampaign(activeCId);
    const vMode = flowEngineService.normalizeMode(campaign?.verificationMode);

    if (vMode === 'ORANGE_BF') {
      const bfResult = await orangeBfService.startOrCheckSub({
        phone: msisdn,
        campaignId: campaign.id,
        visitId: visit.id,
        vendorId: vendor.id,
      });
      const isSubActive = Boolean(bfResult.status === 'active' || bfResult.outcome === 'active' || bfResult.active);
      const statusUpper = String(bfResult.status || bfResult.outcome || (isSubActive ? 'ACTIVE' : 'INACTIVE')).toUpperCase();
      const responsePayload = {
        msisdn,
        status: statusUpper,
        active: isSubActive,
        shouldSkipSubscribe: isSubActive,
        go: isSubActive ? 'page' : 'continue',
        page: isSubActive ? 'THANKYOU' : null,
        visitId: visit.id,
        clickId: visit.clickId,
        vendorId: vendor.id,
        message: isSubActive
          ? 'Subscriber already has an active subscription'
          : 'Subscriber is not active (new user)',
      };
      await logInboundExpose({
        callType: ApiCallType.CHECKSUB,
        visit,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 200,
        responseBody: responsePayload,
        success: true,
        statusLabel: statusUpper,
      });
      return responsePayload;
    }

    if (vMode === 'UNIVERSE_DCB') {
      let dcbOutcome = null;
      try {
        dcbOutcome = await universeDcbService.manualCheck({
          msisdn,
          phone: msisdn,
          campaignId: campaign.id,
          visitId: visit.id,
          serviceId: campaign.serviceId,
        });
      } catch (dcbErr) {
        console.warn('DCB manualCheck error in exposeChecksub:', dcbErr.message);
      }
      const isSubActive = Boolean(dcbOutcome?.outcome === 'ENTITLED' || dcbOutcome?.status === 'ACTIVE');
      const statusUpper = String(dcbOutcome?.status || dcbOutcome?.outcome || (isSubActive ? 'ACTIVE' : 'INACTIVE')).toUpperCase();
      const responsePayload = {
        msisdn,
        status: statusUpper,
        active: isSubActive,
        shouldSkipSubscribe: isSubActive,
        go: isSubActive ? 'page' : 'continue',
        page: isSubActive ? 'THANKYOU' : null,
        visitId: visit.id,
        clickId: visit.clickId,
        vendorId: vendor.id,
        message: isSubActive
          ? 'Subscriber already has an active subscription'
          : 'Subscriber is not active (new user)',
      };
      await logInboundExpose({
        callType: ApiCallType.CHECKSUB,
        visit,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 200,
        responseBody: responsePayload,
        success: true,
        statusLabel: statusUpper,
      });
      return responsePayload;
    }

    if (!apiConfig?.subscriptionApi) {
      const resp = {
        msisdn,
        status: 'INACTIVE',
        active: false,
        visitId: visit.id,
        clickId: visit.clickId,
        vendorId: vendor.id,
        message: 'No subscriptionApi configured; subscriber is considered new',
      };
      await logInboundExpose({
        callType: ApiCallType.CHECKSUB,
        visit,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 200,
        responseBody: resp,
        success: true,
        statusLabel: 'INACTIVE',
      });
      return resp;
    }

    const checkInput = {
      phone: msisdn,
      msisdn,
      campaignId: cId,
      visitId: visit.id,
      country: campaign.country,
      operator: campaign.operator,
      serviceId: campaign.serviceId,
      txid: finalTxid,
      clickId: visit.clickId,
      ip: finalIp,
      ua: finalUa,
    };

    const checkResult = await partnerApiService.checkSubscription(
      apiConfig,
      checkInput,
    );

    const isSubActive = Boolean(checkResult.isActive);
    const rawStatus =
      checkResult.currentStatus ||
      checkResult.subscriptionStatus ||
      checkResult.status ||
      (isSubActive ? 'ACTIVE' : 'INACTIVE');
    const statusUpper = String(rawStatus).toUpperCase();

    const responsePayload = {
      msisdn,
      status: statusUpper,
      active: isSubActive,
      shouldSkipSubscribe: Boolean(checkResult.shouldSkipSubscribe),
      go: checkResult.go || null,
      page: checkResult.page || null,
      visitId: visit.id,
      clickId: visit.clickId,
      vendorId: vendor.id,
      message: isSubActive
        ? 'Subscriber already has an active subscription'
        : 'Subscriber is not active (new user)',
    };

    await logInboundExpose({
      callType: ApiCallType.CHECKSUB,
      visit,
      campaignId: cId,
      phone: msisdn,
      requestUrl: inboundUrl,
      requestBody: inboundBody,
      responseStatus: 200,
      responseBody: responsePayload,
      success: true,
      statusLabel: isSubActive ? 'ACTIVE' : 'INACTIVE',
    });

    return responsePayload;
  };

  /**
   * Public API-expose mediator: mint visit → log inbound → partner OTP → log outbound.
   * Visit ties logs into Campaign Logs / Session Detail with full req/res.
   */
  const exposeSendOtp = async (
    { campaignId, vendorId, phone, pack, ip, ua, txid },
    clientIp,
    meta = {},
  ) => {
    const cId = parseInt(campaignId, 10);
    if (!cId) {
      const err = new Error('campaignId is required');
      err.statusCode = 400;
      throw err;
    }
    if (!phone || !String(phone).trim()) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }

    const msisdn = normalizeMsisdn(phone);
    if (!msisdn) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }
    const inboundUrl =
      meta.requestUrl || `/api/otp/${cId}/${vendorId || '{vendorId}'}/send`;
    const inboundBody = serializeInboundBody({
      msisdn,
      pack: pack || 'daily',
      vendorId: vendorId || null,
    });

    if (await isRateLimited(clientIp, null)) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_SEND_IN,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 429,
        success: false,
        errorMessage: 'Too many requests',
      });
      const err = new Error(
        'Too many requests. Please wait a minute before requesting another OTP.',
      );
      err.statusCode = 429;
      throw err;
    }

    const campaign = await getCampaignRepo().findOne({ where: { id: cId } });
    try {
      assertApiExposeCampaign(campaign);
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_SEND_IN,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    // Evaluate capping & vendor assignment
    let activeCampaign = campaign;
    let activeCId = cId;
    const cappingResult = await cappingService.evaluateCapping(campaign, {
      vendorId,
    });

    if (cappingResult.isCapped) {
      if (
        cappingResult.action === 'fallback' &&
        cappingResult.targetCampaign
      ) {
        activeCampaign = cappingResult.targetCampaign;
        activeCId = activeCampaign.id;
      } else {
        const stoppedMsg = 'Offer is stopped due to capping limit';
        await logInboundExpose({
          callType: ApiCallType.OTP_EXPOSE_SEND_IN,
          campaignId: cId,
          phone: msisdn,
          requestUrl: inboundUrl,
          requestBody: inboundBody,
          responseStatus: 403,
          success: false,
          errorMessage: stoppedMsg,
          statusLabel: 'OFFER_STOPPED',
        });
        const err = new Error(stoppedMsg);
        err.statusCode = 403;
        err.code = 'OFFER_STOPPED';
        throw err;
      }
    }

    let vendor;
    try {
      ({ vendor } = await resolveAssignedVendor(activeCampaign, vendorId));
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_SEND_IN,
        campaignId: activeCId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    const finalIp = ip
      ? String(ip).split(',')[0].trim()
      : clientIp
        ? String(clientIp).split(',')[0].trim()
        : '';
    const finalUa = ua || '';

    const visit = await ensureExposeVisit({
      campaign: activeCampaign,
      phone: msisdn,
      clientIp: finalIp,
      userAgent: finalUa,
      customClickId: txid || null,
      landingUrl: inboundUrl,
      visitStatus: VisitStatus.OTP_SHOWN,
      vendorId: vendor.id,
    });

    await cappingService.incrementCampaignClickCount(
      activeCId,
      activeCampaign.cappingInterval,
      vendor.id,
    );

    const apiConfig = await getApiConfigForCampaign(activeCId);
    const { providerConfig, provider } = smsProviderManager.getProvider(apiConfig);

    if (!(providerConfig.sendUrl || providerConfig.send_url || providerConfig.url)) {
      const msg =
        'Partner OTP send URL is not configured. Set it in Campaign API settings.';
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_SEND_IN,
        visit,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 400,
        success: false,
        errorMessage: msg,
      });
      const err = new Error(msg);
      err.statusCode = 400;
      throw err;
    }

    const tracking = visitPartnerTracking(visit);
    const finalTxid = txid || tracking.rcid || visit.clickId || String(visit.id);
    const context = {
      campaignId: cId,
      campaignName: campaign?.name || '',
      visitId: visit.id,
      pack: pack || 'daily',
      ip: finalIp,
      ua: finalUa,
      txid: finalTxid,
      ...tracking,
    };

    const sendResult = await provider.sendOtp(msisdn, '', providerConfig, context);
    const alreadySubscribed =
      !sendResult?.success &&
      isTerminalExposeVisit(visit) &&
      isAlreadySubscribedText(sendResult?.error, sendResult?.rawResponse);
    const sendStatusLabel = alreadySubscribed ? 'ALREADY_SUBSCRIBED' : undefined;

    // Inbound first (client → us), then outbound (us → partner) for timeline order.
    const responsePayload = {
      message: sendResult?.success
        ? sendResult.message || 'OTP sent successfully'
        : sendResult?.error || 'Failed to send OTP',
      phone: msisdn,
      msisdn,
      provider: 'partner',
      remoteVerify: true,
      responseCode: sendResult?.responseCode ?? null,
      providerRequestId: sendResult?.providerRequestId || null,
      sent: Boolean(sendResult?.success),
      visitId: visit.id,
      clickId: visit.clickId,
      vendorId: vendor.id,
    };

    await logInboundExpose({
      callType: ApiCallType.OTP_EXPOSE_SEND_IN,
      visit,
      campaignId: cId,
      phone: msisdn,
      requestUrl: inboundUrl,
      requestBody: inboundBody,
      responseStatus: sendResult?.success ? 200 : sendResult?.httpStatus || 502,
      responseBody: responsePayload,
      success: Boolean(sendResult?.success),
      errorMessage: sendResult?.success
        ? null
        : sendResult?.error || 'Failed to send OTP',
      statusLabel: sendStatusLabel,
    });

    await logOtpApiCall({
      callType: ApiCallType.OTP_SEND,
      visit,
      campaignId: cId,
      phone: msisdn,
      result: sendResult,
      statusLabel: sendStatusLabel,
    });

    await logOtpEvent(visit.id, VisitEventType.OTP_SEND, {
      source: 'otp_expose',
      campaignId: cId,
      vendorId: vendor.id,
      msisdn,
      pack: pack || 'daily',
      inboundUrl,
      partnerUrl: sendResult?.requestUrl || null,
      responseCode: sendResult?.responseCode ?? null,
      success: Boolean(sendResult?.success),
      alreadySubscribed,
      error: sendResult?.success ? undefined : sendResult?.error,
      httpStatus: sendResult?.httpStatus ?? null,
    });

    if (!sendResult?.success) {
      const err = new Error(sendResult?.error || 'Failed to send OTP');
      err.statusCode = 502;
      throw err;
    }

    if (sendResult.providerRequestId) {
      await redisService.set(
        exposePendingKey(cId, vendor.id, phone),
        {
          providerRequestId: sendResult.providerRequestId,
          phone: msisdn,
          visitId: visit.id,
          vendorId: vendor.id,
        },
        15 * 60,
      );
    }

    return responsePayload;
  };

  const exposeVerifyOtp = async (
    { campaignId, vendorId, phone, otp, otpCode, ip, ua, txid },
    clientIp,
    meta = {},
  ) => {
    const cId = parseInt(campaignId, 10);
    const code = otpCode || otp;
    if (!cId) {
      const err = new Error('campaignId is required');
      err.statusCode = 400;
      throw err;
    }
    if (!phone || !String(phone).trim()) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }
    if (!code || !String(code).trim()) {
      const err = new Error('OTP code is required');
      err.statusCode = 400;
      throw err;
    }

    const msisdn = normalizeMsisdn(phone);
    const otpPin = String(code).trim();
    if (!msisdn) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }
    const inboundUrl =
      meta.requestUrl || `/api/otp/${cId}/${vendorId || '{vendorId}'}/verify`;
    const inboundBody = serializeInboundBody({
      msisdn,
      otp: otpPin,
      vendorId: vendorId || null,
    });

    if (await isBruteForceAttempt(clientIp, null)) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_VERIFY_IN,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 429,
        success: false,
        errorMessage: 'Too many failed verification attempts',
      });
      const err = new Error(
        'Too many failed verification attempts. Please try again later.',
      );
      err.statusCode = 429;
      throw err;
    }

    const campaign = await getCampaignRepo().findOne({ where: { id: cId } });
    try {
      assertApiExposeCampaign(campaign);
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_VERIFY_IN,
        campaignId: cId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    let activeCampaign = campaign;
    let activeCId = cId;
    const cappingResult = await cappingService.evaluateCapping(campaign, {
      vendorId,
    });

    if (
      cappingResult.isCapped &&
      cappingResult.action === 'fallback' &&
      cappingResult.targetCampaign
    ) {
      activeCampaign = cappingResult.targetCampaign;
      activeCId = activeCampaign.id;
    }

    let vendor;
    let tracking;
    try {
      ({ vendor, tracking } = await resolveAssignedVendor(activeCampaign, vendorId));
    } catch (err) {
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_VERIFY_IN,
        campaignId: activeCId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: err.statusCode || 400,
        success: false,
        errorMessage: err.message,
      });
      throw err;
    }

    const finalIp = ip
      ? String(ip).split(',')[0].trim()
      : clientIp
        ? String(clientIp).split(',')[0].trim()
        : '';
    const finalUa = ua || '';

    const visit = await ensureExposeVisit({
      campaign: activeCampaign,
      phone: msisdn,
      clientIp: finalIp,
      userAgent: finalUa,
      customClickId: txid || null,
      landingUrl: inboundUrl,
      visitStatus: VisitStatus.OTP_SHOWN,
      vendorId: vendor.id,
    });

    const apiConfig = await getApiConfigForCampaign(activeCId);
    const { providerConfig, provider } = smsProviderManager.getProvider(apiConfig);

    if (!(providerConfig.verifyUrl || providerConfig.verify_url)) {
      const msg =
        'Partner OTP verify URL is not configured. Set it in Campaign API settings.';
      await logInboundExpose({
        callType: ApiCallType.OTP_EXPOSE_VERIFY_IN,
        visit,
        campaignId: activeCId,
        phone: msisdn,
        requestUrl: inboundUrl,
        requestBody: inboundBody,
        responseStatus: 400,
        success: false,
        errorMessage: msg,
      });
      const err = new Error(msg);
      err.statusCode = 400;
      throw err;
    }

    let providerRequestId = '';
    const pending =
      (await redisService.get(exposePendingKey(activeCId, vendor.id, phone))) ||
      (await redisService.get(exposePendingKey(cId, vendor.id, phone)));
    if (pending?.providerRequestId) {
      providerRequestId = pending.providerRequestId;
    }

    const visitTracking = visitPartnerTracking(visit);
    const finalTxid = txid || visitTracking.rcid || visit.clickId || String(visit.id);
    const context = {
      campaignId: cId,
      campaignName: campaign?.name || '',
      visitId: visit.id,
      ip: finalIp,
      ua: finalUa,
      txid: finalTxid,
      ...visitTracking,
    };

    const verifyResult = await provider.verifyOtp(
      msisdn,
      otpPin,
      providerRequestId,
      providerConfig,
      context,
    );

    let held = false;
    let payoutSeq = null;
    const trackingPayout =
      tracking?.payoutPercent != null && tracking.payoutPercent !== ''
        ? tracking.payoutPercent
        : providerConfig?.payoutPercent;
    let payoutPercent = parsePayoutPercent(trackingPayout);
    const alreadyVerified = isTerminalExposeVisit(visit);
    if (verifyResult?.success) {
      const decision = await resolveExposePayoutHold(
        cId,
        vendor.id,
        trackingPayout,
        visit.clickId || String(visit.id),
      );
      held = decision.held;
      payoutSeq = decision.seq;
      payoutPercent = decision.payoutPercent;
    }

    const clientSuccess = Boolean(verifyResult?.success) && !held;
    const clientError = held
      ? HELD_OTP_MESSAGE
      : verifyResult?.error || 'OTP verification failed';
    const inboundHttpStatus = clientSuccess
      ? 200
      : held
        ? 400
        : verifyResult?.httpStatus || 400;
    const inboundBodyOut = held
      ? {
          statusCode: 400,
          error: 'Error',
          message: HELD_OTP_MESSAGE,
        }
      : {
          message: clientSuccess
            ? verifyResult.message || 'OTP verified successfully'
            : clientError,
          phone: msisdn,
          msisdn,
          verified: clientSuccess,
          responseCode: verifyResult?.responseCode ?? null,
          visitId: visit.id,
          clickId: visit.clickId,
          vendorId: vendor.id,
        };

    await logInboundExpose({
      callType: ApiCallType.OTP_EXPOSE_VERIFY_IN,
      visit,
      campaignId: cId,
      phone: msisdn,
      requestUrl: inboundUrl,
      requestBody: inboundBody,
      responseStatus: inboundHttpStatus,
      responseBody: inboundBodyOut,
      success: clientSuccess,
      errorMessage: clientSuccess ? null : clientError,
      statusLabel: held ? 'HELD' : clientSuccess ? 'SUCCESS' : 'FAILED',
    });

    await logOtpApiCall({
      callType: ApiCallType.OTP_VERIFY,
      visit,
      campaignId: cId,
      phone: msisdn,
      result: verifyResult,
    });

    await logOtpEvent(visit.id, VisitEventType.OTP_VERIFY, {
      source: 'otp_expose',
      campaignId: cId,
      vendorId: vendor.id,
      msisdn,
      inboundUrl,
      partnerUrl: verifyResult?.requestUrl || null,
      responseCode: verifyResult?.responseCode ?? null,
      success: Boolean(verifyResult?.success),
      held,
      payoutPercent,
      seq: payoutSeq,
      clientResponse: held ? 'invalid_otp' : undefined,
      error: verifyResult?.success ? undefined : verifyResult?.error,
      httpStatus: verifyResult?.httpStatus ?? null,
    });

    if (!verifyResult?.success) {
      const err = new Error(verifyResult?.error || 'OTP verification failed');
      err.statusCode = 400;
      throw err;
    }

    if (!alreadyVerified) {
      await getVisitRepo().update(
        { id: visit.id },
        { otpVerifiedAt: new Date(), visitStatus: VisitStatus.SUCCESS },
      );
      const convCampaignId = visit.campaignId || activeCId;
      await cappingService.incrementCampaignConversionCount(
        convCampaignId,
        activeCampaign.cappingInterval,
        vendor.id,
      );
      await queueExposeConversionPostback({
        visitId: visit.id,
        visit,
        msisdn,
        campaignId: convCampaignId,
        trackingId: activeCampaign?.trackingId || '',
        vendorId: vendor.id,
        held,
        payoutPercent,
        seq: payoutSeq,
      });
    }
    await redisService.del(exposePendingKey(activeCId, vendor.id, phone));
    await redisService.del(exposePendingKey(cId, vendor.id, phone));

    if (held) {
      const err = new Error(HELD_OTP_MESSAGE);
      err.statusCode = 400;
      throw err;
    }

    return inboundBodyOut;
  };

  const isVisitOtpVerified = async (visitId, phone) => {
    if (!visitId) return false;
    const visit = await getVisitRepo().findOne({
      where: { id: parseInt(visitId, 10) },
    });
    if (!visit?.otpVerifiedAt) return false;
    if (phone && visit.phone && String(visit.phone).trim() !== String(phone).trim()) {
      return false;
    }
    return true;
  };

  return {
    sendOtp,
    verifyOtp,
    exposeChecksub,
    exposeSendOtp,
    exposeVerifyOtp,
    isRateLimited,
    isBruteForceAttempt,
    isVisitOtpVerified,
  };
};

export const otpService = createOtpService();
