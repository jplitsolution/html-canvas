import { getRepo } from '../../infra/database.js';
import { getRedisClient } from '../../infra/redis.js';
import {
  ApiConfig,
  Campaign,
  CampaignTracking,
  Visit,
  VisitEvent,
  VisitEventType,
  VisitStatus,
} from '../../database/entities/index.js';
import { mintClickId, parseTrackingId } from '../../common/utils/tracking.util.js';
import { partnerApiService } from '../flow-engine/partner-api.service.js';
import { partnerOtpProvider } from './partner.provider.js';
import { HELD_OTP_MESSAGE, resolveApprovalHold } from './approval-hold.helper.js';
import { fireVendorPostback, registerPendingPostback } from '../vendors/postback.service.js';

function parseJson(raw, fallback = {}) {
  if (!raw) return fallback;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return fallback;
  }
}

async function loadCampaignAndConfig(rawCampaignId) {
  const parsed = parseTrackingId(rawCampaignId);
  const id = parsed?.campaignId || Number(rawCampaignId);
  if (!id) {
    const err = new Error('Invalid campaignId');
    err.statusCode = 400;
    throw err;
  }
  const campaign = await getRepo(Campaign).findOne({ where: { id } });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  const apiConfig = await getRepo(ApiConfig).findOne({ where: { campaignId: campaign.id } });
  const otpConfig = parseJson(apiConfig?.otpConfigJson, {});
  return { campaign, apiConfig, otpConfig };
}

async function logVisitEvent(visitId, eventType, metadata = {}) {
  if (!visitId) return;
  await getRepo(VisitEvent).save(
    getRepo(VisitEvent).create({ visitId, eventType, metadata }),
  );
}

/** WAP OTP Send: CheckSub first -> reserve send limit -> partner sendUrl */
export async function sendWapOtp({ visitId, campaignId, phone }) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) {
    const err = new Error('Phone number is required');
    err.statusCode = 400;
    throw err;
  }

  let visit = null;
  if (visitId) {
    visit = await getRepo(Visit).findOne({ where: { id: Number(visitId) } });
  }
  const targetCampId = visit?.campaignId || campaignId;
  const { campaign, apiConfig, otpConfig } = await loadCampaignAndConfig(targetCampId);

  // CheckSub before partner OTP
  if (apiConfig?.subscriptionApi) {
    const sub = await partnerApiService.checkSubscription(apiConfig, {
      phone: cleanPhone,
      visitId: visit?.id,
      campaignId: campaign.id,
      serviceId: campaign.serviceId,
      clickId: visit?.clickId,
      rcid: visit?.rcid,
    });
    if (sub.shouldSkipSubscribe) {
      if (visit) {
        visit.phone = cleanPhone;
        visit.visitStatus = VisitStatus.SUBSCRIBED;
        visit.checksubStatus = sub.status;
        visit.checksubExecutedAt = new Date();
        await getRepo(Visit).save(visit);
      }
      return {
        alreadySubscribed: true,
        nextPage: 'THANKYOU',
        forwardUrl: campaign.successRedirectUrl || null,
        message: 'Subscriber is already active',
      };
    }
  }

  const res = await partnerOtpProvider.sendOtp(cleanPhone, otpConfig, {
    visitId: visit?.id,
    campaignId: campaign.id,
    serviceId: campaign.serviceId,
    clickId: visit?.clickId,
    rcid: visit?.rcid,
    headersJson: apiConfig?.headersJson,
  });

  if (visit) {
    visit.phone = cleanPhone;
    await getRepo(Visit).save(visit);
    await logVisitEvent(visit.id, VisitEventType.OTP_SEND, {
      phone: cleanPhone,
      txid: res.txid,
    });
  }

  return {
    success: true,
    txid: res.txid,
    message: res.message,
  };
}

/** WAP OTP Verify: partner verifyUrl -> set visit.otpVerifiedAt -> optional postback register */
export async function verifyWapOtp({ visitId, campaignId, phone, otp, txid }) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const cleanOtp = String(otp || '').trim();
  if (!cleanPhone || !cleanOtp) {
    const err = new Error('Phone number and OTP are required');
    err.statusCode = 400;
    throw err;
  }

  let visit = null;
  if (visitId) {
    visit = await getRepo(Visit).findOne({ where: { id: Number(visitId) } });
  }
  const targetCampId = visit?.campaignId || campaignId;
  const { campaign, apiConfig, otpConfig } = await loadCampaignAndConfig(targetCampId);

  const res = await partnerOtpProvider.verifyOtp(cleanPhone, cleanOtp, otpConfig, {
    visitId: visit?.id,
    campaignId: campaign.id,
    serviceId: campaign.serviceId,
    clickId: visit?.clickId,
    rcid: visit?.rcid,
    txid,
    headersJson: apiConfig?.headersJson,
  });

  if (visit) {
    visit.phone = cleanPhone;
    visit.otpVerifiedAt = new Date();
    await getRepo(Visit).save(visit);
    await logVisitEvent(visit.id, VisitEventType.OTP_VERIFY, { phone: cleanPhone });

    if (
      campaign.postbackRegisterAt === 'otp' ||
      campaign.postbackRegisterAt === 'both'
    ) {
      await registerPendingPostback({
        visitId: visit.id,
        campaignId: campaign.id,
        vendorId: visit.vendorId,
        msisdn: cleanPhone,
        campid: visit.campid,
        trackingCampid: visit.trackingCampid,
        clickId: visit.clickId,
        rcid: visit.rcid,
      });
    }
  }

  return {
    success: true,
    verified: true,
    message: res.message,
  };
}

/** API Expose: checksub / send / verify for external vendors */
function assertApiExposeAllowed(campaign) {
  const flow = parseJson(campaign.flowConfig, {});
  if (String(flow.entryPage || '').toUpperCase() !== 'API_EXPOSE') {
    const err = new Error('API Expose is not enabled on this campaign (set entryPage = API_EXPOSE)');
    err.statusCode = 400;
    throw err;
  }
}

export async function exposeChecksub({ campaignId, vendorId, phone }) {
  const { campaign, apiConfig } = await loadCampaignAndConfig(campaignId);
  assertApiExposeAllowed(campaign);
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) {
    const err = new Error('msisdn / phone is required');
    err.statusCode = 400;
    throw err;
  }
  const sub = await partnerApiService.checkSubscription(apiConfig, {
    phone: cleanPhone,
    campaignId: campaign.id,
    serviceId: campaign.serviceId,
  });
  return {
    campaignId: campaign.id,
    vendorId: vendorId ? Number(vendorId) : null,
    msisdn: cleanPhone,
    subscribed: Boolean(sub.isActive),
    status: sub.status,
  };
}

export async function exposeSendOtp({ campaignId, vendorId, phone, clickId, rcid, campid }) {
  const { campaign, apiConfig, otpConfig } = await loadCampaignAndConfig(campaignId);
  assertApiExposeAllowed(campaign);
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) {
    const err = new Error('msisdn / phone is required');
    err.statusCode = 400;
    throw err;
  }

  const visit = await getRepo(Visit).save(
    getRepo(Visit).create({
      campaignId: campaign.id,
      vendorId: vendorId ? Number(vendorId) : null,
      phone: cleanPhone,
      clickId: clickId || mintClickId(24),
      rcid: rcid || '',
      campid: campid || '',
      country: campaign.country,
      operator: campaign.operator,
      visitStatus: VisitStatus.OTP_SHOWN,
      pageType: 'API_EXPOSE',
    }),
  );

  const res = await partnerOtpProvider.sendOtp(cleanPhone, otpConfig, {
    visitId: visit.id,
    campaignId: campaign.id,
    serviceId: campaign.serviceId,
    clickId: visit.clickId,
    rcid: visit.rcid,
    headersJson: apiConfig?.headersJson,
  });

  await logVisitEvent(visit.id, VisitEventType.OTP_SEND, { phone: cleanPhone, expose: true });

  return {
    success: true,
    visitId: visit.id,
    clickId: visit.clickId,
    txid: res.txid,
    message: res.message,
  };
}

export async function exposeVerifyOtp({ campaignId, vendorId, phone, otp, txid, clickId, rcid }) {
  const { campaign, apiConfig, otpConfig } = await loadCampaignAndConfig(campaignId);
  assertApiExposeAllowed(campaign);
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const cleanOtp = String(otp || '').trim();
  if (!cleanPhone || !cleanOtp) {
    const err = new Error('msisdn and otp are required');
    err.statusCode = 400;
    throw err;
  }

  let visit = await getRepo(Visit).findOne({
    where: { campaignId: campaign.id, phone: cleanPhone },
    order: { id: 'DESC' },
  });
  if (!visit) {
    visit = await getRepo(Visit).save(
      getRepo(Visit).create({
        campaignId: campaign.id,
        vendorId: vendorId ? Number(vendorId) : null,
        phone: cleanPhone,
        clickId: clickId || mintClickId(24),
        rcid: rcid || '',
        visitStatus: VisitStatus.OTP_SHOWN,
        pageType: 'API_EXPOSE',
      }),
    );
  }

  await partnerOtpProvider.verifyOtp(cleanPhone, cleanOtp, otpConfig, {
    visitId: visit.id,
    campaignId: campaign.id,
    serviceId: campaign.serviceId,
    clickId: visit.clickId,
    rcid: visit.rcid,
    txid,
    headersJson: apiConfig?.headersJson,
  });

  visit.otpVerifiedAt = new Date();
  visit.visitStatus = VisitStatus.SUCCESS;
  await getRepo(Visit).save(visit);
  await logVisitEvent(visit.id, VisitEventType.OTP_VERIFY, { phone: cleanPhone, expose: true });

  // Payout % Approval Hold check
  let payoutPercent = 100;
  if (vendorId) {
    const tracking = await getRepo(CampaignTracking).findOne({
      where: { campaignId: campaign.id, vendorId: Number(vendorId) },
    });
    if (tracking) payoutPercent = tracking.payoutPercent;
  }

  const hold = await resolveApprovalHold(getRedisClient(), {
    campaignId: campaign.id,
    vendorId,
    payoutPercent,
  });

  if (hold.held) {
    await registerPendingPostback({
      visitId: visit.id,
      campaignId: campaign.id,
      vendorId: vendorId ? Number(vendorId) : null,
      msisdn: cleanPhone,
      clickId: visit.clickId,
      rcid: visit.rcid,
      status: 'skipped',
    });
    const err = new Error(HELD_OTP_MESSAGE);
    err.statusCode = 400;
    throw err;
  }

  const pb = await registerPendingPostback({
    visitId: visit.id,
    campaignId: campaign.id,
    vendorId: vendorId ? Number(vendorId) : null,
    msisdn: cleanPhone,
    clickId: visit.clickId,
    rcid: visit.rcid,
    status: 'pending',
  });
  if (pb?.postbackUrl) {
    await fireVendorPostback(pb.id);
  }

  return {
    success: true,
    verified: true,
    visitId: visit.id,
    clickId: visit.clickId,
  };
}
