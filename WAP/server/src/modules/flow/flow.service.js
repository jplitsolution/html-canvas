import { getRepo } from '../../infra/database.js';
import {
  ApiConfig,
  Campaign,
  ConversionPostback,
  Vendor,
  Visit,
  VisitEvent,
  VisitEventType,
  VisitStatus,
} from '../../database/entities/index.js';
import { parseTrackingId, mintClickId, substituteMacros } from '../../common/utils/tracking.util.js';
import { getDefaultFlowConfig, normalizeModeId } from '../campaigns/flow-graph.util.js';
import { getDefaultFunnelPageData } from '../../database/seeds/funnel-pages.seed.js';
import { partnerApiService } from '../flow-engine/partner-api.service.js';
import { fireVendorPostback, registerPendingPostback } from '../vendors/postback.service.js';

async function resolveCampaign(rawCampid) {
  const parsed = parseTrackingId(rawCampid);
  if (!parsed?.campaignId) {
    const err = new Error('Invalid or missing campid');
    err.statusCode = 400;
    throw err;
  }
  const campaign = await getRepo(Campaign).findOne({
    where: { id: parsed.campaignId },
    relations: ['pages', 'pages.template', 'apiConfig'],
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  return campaign;
}

function parseFlow(campaign) {
  const mode = normalizeModeId(campaign.verificationMode);
  if (!campaign.flowConfig) return getDefaultFlowConfig(mode);
  try {
    return JSON.parse(campaign.flowConfig);
  } catch {
    return getDefaultFlowConfig(mode);
  }
}

function assertNotApiExpose(flowConfig) {
  if (String(flowConfig?.entryPage || '').toUpperCase() === 'API_EXPOSE') {
    const err = new Error('This campaign is configured for API_EXPOSE mode (WAP pages disabled)');
    err.statusCode = 400;
    throw err;
  }
}

async function resolveOrCreateVisit(campaign, query = {}, reqMeta = {}) {
  const visitRepo = getRepo(Visit);
  const rcid = String(query.rcid || '').trim() || mintClickId(16);

  let visit = await visitRepo.findOne({
    where: { campaignId: campaign.id, rcid },
    order: { id: 'DESC' },
  });

  if (!visit) {
    let vendorId = null;
    if (query.vid) {
      const vendor = await getRepo(Vendor).findOne({
        where: { code: String(query.vid).trim().toLowerCase() },
      });
      if (vendor) vendorId = vendor.id;
    }

    visit = await visitRepo.save(
      visitRepo.create({
        campaignId: campaign.id,
        country: campaign.country,
        operator: campaign.operator,
        vendorId,
        clickId: mintClickId(24),
        rcid,
        campid: query.campid || '',
        trackingCampid: query.tracking_campid || '',
        ipAddress: reqMeta.ip || null,
        userAgent: reqMeta.userAgent || null,
        landingUrl: reqMeta.landingUrl || null,
        visitStatus: VisitStatus.VISIT,
      }),
    );

    await getRepo(VisitEvent).save(
      getRepo(VisitEvent).create({
        visitId: visit.id,
        eventType: VisitEventType.VISIT,
        metadata: { rcid, clickId: visit.clickId },
      }),
    );
  }

  return visit;
}

async function logEvent(visitId, eventType, metadata = {}) {
  if (!visitId) return;
  await getRepo(VisitEvent).save(
    getRepo(VisitEvent).create({ visitId, eventType, metadata }),
  );
}

export async function getFlowEntry(query = {}, reqMeta = {}) {
  const campaign = await resolveCampaign(query.tracking_campid || query.campid);
  const flowConfig = parseFlow(campaign);
  assertNotApiExpose(flowConfig);

  const mode = normalizeModeId(campaign.verificationMode);
  const visit = await resolveOrCreateVisit(campaign, query, reqMeta);

  return {
    visitId: visit.id,
    clickId: visit.clickId,
    rcid: visit.rcid,
    campaignId: campaign.id,
    name: campaign.name,
    verificationMode: mode,
    funnelLayout: campaign.funnelLayout || 'classic',
    entryPage: flowConfig.entryPage || 'HOME',
    successRedirectUrl: campaign.successRedirectUrl,
    successRedirectMode: campaign.successRedirectMode || 'thankyou',
    cgRedirectUrl: campaign.cgRedirectUrl,
  };
}

export async function detectMsisdn({ campid, tracking_campid, rcid, headers = {} }, reqMeta = {}) {
  const campaign = await resolveCampaign(tracking_campid || campid);
  const flowConfig = parseFlow(campaign);
  assertNotApiExpose(flowConfig);

  const mode = normalizeModeId(campaign.verificationMode);
  const visit = await resolveOrCreateVisit(campaign, { campid, tracking_campid, rcid }, reqMeta);

  if (mode === 'NONE' && campaign.cgRedirectUrl) {
    return {
      visitId: visit.id,
      resolved: false,
      externalRedirect: substituteMacros(campaign.cgRedirectUrl, {
        click_id: visit.clickId,
        rcid: visit.rcid,
      }),
    };
  }

  const startCfg = flowConfig.startConfig || {};
  const allowsHe = mode !== 'OTP_ONLY' && startCfg.runHe !== false;
  const headerPhone = allowsHe
    ? headers['x-msisdn'] || headers['x-msisdn-number'] || headers['msisdn'] || null
    : null;

  if (headerPhone) {
    visit.phone = String(headerPhone).replace(/\D/g, '');
    await getRepo(Visit).save(visit);
  }

  return {
    visitId: visit.id,
    clickId: visit.clickId,
    rcid: visit.rcid,
    resolved: Boolean(headerPhone),
    msisdn: visit.phone || null,
    entryPage: flowConfig.entryPage || 'HOME',
    verificationMode: mode,
  };
}

export async function getFlowPage({ campid, tracking_campid, pageType, visitId }) {
  const campaign = await resolveCampaign(tracking_campid || campid);
  const flowConfig = parseFlow(campaign);
  assertNotApiExpose(flowConfig);

  const mode = normalizeModeId(campaign.verificationMode);
  let targetType = String(pageType || flowConfig.entryPage || 'HOME').toUpperCase();

  let visit = null;
  if (visitId) {
    visit = await getRepo(Visit).findOne({ where: { id: Number(visitId) } });
  }

  // guardConfirmThankYou for OTP_ONLY
  if (
    mode === 'OTP_ONLY' &&
    (targetType === 'CONFIRM' || targetType === 'THANKYOU') &&
    visit &&
    !visit.otpVerifiedAt
  ) {
    const sub = await partnerApiService
      .checkSubscription(campaign.apiConfig, {
        phone: visit.phone,
        visitId: visit.id,
        campaignId: campaign.id,
        serviceId: campaign.serviceId,
      })
      .catch(() => null);
    if (!sub?.shouldSkipSubscribe) {
      targetType = flowConfig.entryPage || 'OTP';
    }
  }

  if (visit) {
    visit.pageType = targetType;
    await getRepo(Visit).save(visit);
    if (targetType === 'HOME') await logEvent(visit.id, VisitEventType.HOME_VIEW);
    if (targetType === 'OTP') await logEvent(visit.id, VisitEventType.OTP_VIEW);
    if (targetType === 'CONFIRM') await logEvent(visit.id, VisitEventType.CONFIRM_VIEW);
  }

  const page = (campaign.pages || []).find((p) => p.pageType === targetType);
  const data =
    page?.template?.data ||
    getDefaultFunnelPageData(targetType, { verificationMode: campaign.verificationMode });

  return {
    campaignId: campaign.id,
    visitId: visit?.id || null,
    pageType: targetType,
    verificationMode: mode,
    data,
  };
}

export async function transitionFlow({
  campid,
  tracking_campid,
  visitId,
  fromPage,
  action,
  condition,
  phone,
  pack,
}) {
  const campaign = await resolveCampaign(tracking_campid || campid);
  const flowConfig = parseFlow(campaign);
  const mode = normalizeModeId(campaign.verificationMode);
  const source = String(fromPage || 'HOME').toUpperCase();
  const act = String(action || '').toUpperCase();
  const cond = String(condition || '').toUpperCase();

  let visit = null;
  if (visitId) {
    visit = await getRepo(Visit).findOne({ where: { id: Number(visitId) } });
  }

  if (act === 'RETRY') {
    return { nextPage: flowConfig.entryPage || 'HOME' };
  }

  const edges = (flowConfig.edges || []).filter((e) => e.source === source);
  const findGraph = (c, fallback) =>
    edges.find((e) => e.condition === c)?.target ||
    edges.find((e) => e.condition === 'DEFAULT')?.target ||
    fallback;

  // 1. Transition FROM OTP
  if (source === 'OTP' && (cond === 'OTP_VERIFIED' || act === 'CONTINUE')) {
    const msisdn = String(phone || visit?.phone || '').replace(/\D/g, '');
    if (!msisdn) {
      const err = new Error('Phone number is required to continue from OTP');
      err.statusCode = 400;
      throw err;
    }
    if (visit && !visit.otpVerifiedAt) {
      const err = new Error('Phone number has not been verified with OTP');
      err.statusCode = 403;
      throw err;
    }

    // Blocklist check
    const block = await partnerApiService.checkBlocklist(campaign.apiConfig, {
      phone: msisdn,
      visitId: visit?.id,
      campaignId: campaign.id,
      clickId: visit?.clickId,
      rcid: visit?.rcid,
      country: campaign.country,
      operator: campaign.operator,
    });
    if (block.blocked) {
      if (visit) {
        visit.visitStatus = VisitStatus.BLOCKED;
        await getRepo(Visit).save(visit);
        await logEvent(visit.id, VisitEventType.BLOCKED, { reason: block.reason });
      }
      return { nextPage: 'BLOCKED', condition: 'BLOCKED' };
    }

    // CheckSub after OTP
    const sub = await partnerApiService.checkSubscription(campaign.apiConfig, {
      phone: msisdn,
      visitId: visit?.id,
      campaignId: campaign.id,
      serviceId: campaign.serviceId,
      clickId: visit?.clickId,
      rcid: visit?.rcid,
    });
    if (sub.shouldSkipSubscribe) {
      return {
        nextPage: 'THANKYOU',
        condition: 'ACTIVE_SUBSCRIBER',
        successRedirectUrl: campaign.successRedirectUrl,
        successRedirectMode: campaign.successRedirectMode,
      };
    }

    let nextPage = findGraph('OTP_VERIFIED', 'CONFIRM');
    if (nextPage === 'CONFIRM' && campaign.funnelLayout === 'packs_on_home') {
      nextPage = 'HOME';
    }
    return { nextPage, condition: 'OTP_VERIFIED' };
  }

  // 2. Transition FROM HOME in OTP_ONLY when clicking Subscribe -> go to OTP if not yet verified
  if (
    source === 'HOME' &&
    mode === 'OTP_ONLY' &&
    (act === 'SUBSCRIBE' || act === 'DEFAULT') &&
    (!visit || !visit.otpVerifiedAt)
  ) {
    return { nextPage: findGraph('DEFAULT', 'OTP'), condition: 'DEFAULT' };
  }

  // 3. Final SUBSCRIBE / CONFIRM
  if (act === 'SUBSCRIBE' || act === 'CONFIRM') {
    const msisdn = String(phone || visit?.phone || '').replace(/\D/g, '');
    if (visit) {
      await logEvent(
        visit.id,
        act === 'CONFIRM' ? VisitEventType.CONFIRM_CLICK : VisitEventType.SUBSCRIBE_CLICK,
        { pack: pack || 'daily' },
      );
    }

    const subRes = await partnerApiService.subscribe(campaign.apiConfig, {
      phone: msisdn,
      pack: pack || 'daily',
      visitId: visit?.id,
      campaignId: campaign.id,
      serviceId: campaign.serviceId,
      clickId: visit?.clickId,
      rcid: visit?.rcid,
    });

    const outcomeToPage = {
      SUBSCRIBED: 'THANKYOU',
      PENDING: 'INPROGRESS',
      LOW_BALANCE: 'LOW_BALANCE',
      BLOCKED: 'BLOCKED',
      ERROR: 'ERROR',
    };
    const nextPage = findGraph(subRes.outcome, outcomeToPage[subRes.outcome] || 'THANKYOU');

    if (visit) {
      visit.visitStatus =
        subRes.outcome === 'SUBSCRIBED' ? VisitStatus.SUCCESS : VisitStatus.FAILED;
      await getRepo(Visit).save(visit);
      await logEvent(
        visit.id,
        subRes.outcome === 'SUBSCRIBED'
          ? VisitEventType.SUBSCRIBE_SUCCESS
          : VisitEventType.SUBSCRIBE_FAILED,
        { outcome: subRes.outcome },
      );

      if (
        (subRes.outcome === 'SUBSCRIBED' || subRes.outcome === 'PENDING') &&
        (campaign.postbackRegisterAt === 'confirm' ||
          campaign.postbackRegisterAt === 'both' ||
          !campaign.postbackRegisterAt)
      ) {
        await registerPendingPostback({
          visitId: visit.id,
          campaignId: campaign.id,
          vendorId: visit.vendorId,
          msisdn,
          campid: visit.campid,
          trackingCampid: visit.trackingCampid,
          clickId: visit.clickId,
          rcid: visit.rcid,
        });
      }
    }

    return {
      nextPage,
      condition: subRes.outcome,
      successRedirectUrl: campaign.successRedirectUrl,
      successRedirectMode: campaign.successRedirectMode,
    };
  }

  const matched =
    edges.find((e) => e.condition === cond) ||
    edges.find((e) => e.condition === act) ||
    edges.find((e) => e.condition === 'DEFAULT');

  return { nextPage: matched?.target || 'THANKYOU', condition: matched?.condition || 'DEFAULT' };
}

export async function handleOperatorCallback(params = {}) {
  const clickId = params.click_id || params.clickId || null;
  const msisdn = params.msisdn ? String(params.msisdn).replace(/\D/g, '') : null;
  const operatorStatus = String(params.status || '').trim().toLowerCase();

  const repo = getRepo(ConversionPostback);
  let pb = null;
  if (clickId) pb = await repo.findOne({ where: { clickId } });
  if (!pb && msisdn) pb = await repo.findOne({ where: { msisdn } });

  if (!pb) {
    return { matched: false, message: 'No matching postback found' };
  }

  pb.operatorStatus = operatorStatus;
  pb.status = 'received';
  await repo.save(pb);

  if (pb.visitId) {
    await logEvent(pb.visitId, VisitEventType.CALLBACK_RECEIVED, { operatorStatus });
  }

  const allowed = ['active', 'success', 'ok', 'subscribed', '1', 'true', ''];
  if (allowed.includes(operatorStatus)) {
    const fired = await fireVendorPostback(pb.id);
    return { matched: true, postback: fired };
  }

  pb.status = 'skipped';
  await repo.save(pb);
  return { matched: true, postback: pb };
}
