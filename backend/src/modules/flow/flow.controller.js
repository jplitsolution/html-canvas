import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { redisService } from '../../common/services/redis.service.js';
import { flowService } from './flow.service.js';
import { postbackService } from '../partners/postback.service.js';
import { CampaignPageType } from '../../database/entities/campaign-page.entity.js';
import {
  resolveRequestMsisdn,
  resolveAttributionParams,
  resolveCampidParams,
} from './helpers/request.util.js';
import { priorityCheck } from './helpers/priority.controller.js';
import { universeDcbService } from './universe-dcb.service.js';
import { universeDcbExposeService } from './universe-dcb-expose.service.js';
import { orangeBfService } from './orange-bf.service.js';
import { orangeBfExposeService } from './orange-bf-expose.service.js';
import { asiacellBeecellService } from './asiacell-beecell.service.js';
import { asiacellBeecellExposeService } from './asiacell-beecell-expose.service.js';
import { flowEngineService } from './flow-engine.service.js';
import {
  decorateUniverseDcbDetectResponse,
  decorateUniverseDcbPageResponse,
  isExplicitHomeDestination,
} from './helpers/universe-dcb-runtime.js';
import getConfig from '../../config/configuration.js';

const debugFields = (allHeaders, resolved, heSource) => {
  if (getConfig().environment === 'production') return {};
  return {
    debugHeaders: allHeaders,
    debugHeaderPhone: resolved.headerPhone || null,
    debugMsisdnSource:
      heSource === 'browser' ? 'browser_he' : resolved.source,
  };
};

const dcbInput = (req, dcbSource) => {
  const values = { ...(req.query || {}), ...(req.body || {}) };
  const camp = resolveCampidParams(values);
  return {
    country: values.country,
    operator: values.operator,
    campid: camp.campid,
    trackingCampid: camp.trackingCampid,
    msisdn: values.msisdn || values.phone,
    serviceId: values.serviceId || values.service_id,
    purchaseTypeId: values.purchaseTypeId || values.purchase_type_id,
    transactionChannel: values.transactionChannel || values.transaction_channel,
    visitId: values.visitId || values.visit_id,
    pin: values.pin || values.pincode,
    dcbSource,
  };
};

export const flowController = {
  detectMsisdn: asyncHandler(async (req, res) => {
    const q = req.query || {};
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const allHeaders = { ...(req.headers || {}) };
    // POST body can carry browser HE MSISDN without putting JWT logs in the query string.
    const mergedQ = {
      ...q,
      msisdn: body.msisdn || body.phone || q.msisdn || q.phone,
      phone: body.phone || body.msisdn || q.phone || q.msisdn,
      visitId: body.visitId || q.visitId,
      sessionId:
        body.sessionId || body.session_id || q.sessionId || q.session_id,
      heSource: body.heSource || q.heSource || q.he_source,
      heClientError: body.heClientError || q.heClientError,
    };
    const resolved = resolveRequestMsisdn(req.headers, mergedQ);
    const camp = resolveCampidParams({ ...q, ...body });
    const ipAddress =
      req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    const heSource = String(mergedQ.heSource || '')
      .toLowerCase()
      .trim();

    // Browser Safaricom HE: hint from client body only (HE_DUMMY applied in he.service
    // if masked MSISDN fails and HE_DUMMY_MSISDN is set).
    const browserPhone = String(body.msisdn || body.phone || '').replace(
      /\D/g,
      '',
    );
    const phoneForDetect =
      heSource === 'browser' ? browserPhone : resolved.phone;

    // HE debug headers are returned in the JSON body; frontend logs them in the browser.

    const detectInput = {
      country: q.country || body.country,
      operator: q.operator || body.operator,
      campid: camp.campid,
      trackingCampid: camp.trackingCampid,
      phone: phoneForDetect,
      clickId:
        q.click_id || q.clickId || q.clickid || body.clickId || body.click_id,
      rcid: q.rcid || body.rcid,
      visitId: mergedQ.visitId ? Number(mergedQ.visitId) : undefined,
      sessionId: mergedQ.sessionId || req.headers['x-session-id'],
      heSource: heSource || undefined,
      heClientLogs: body.heClientLogs || null,
      heClientError: mergedQ.heClientError || null,
      ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      userAgent,
      landingUrl: q.landingUrl || q.landing_url || body.landingUrl,
      vid: q.vid || body.vid,
    };
    let result = await flowService.detectMsisdn(detectInput);

    const campaign = await flowService.resolveCampaign(detectInput);
    if (
      flowEngineService.normalizeMode(campaign?.verificationMode) ===
      'UNIVERSE_DCB'
    ) {
      let runtime = {};
      try {
        runtime = await universeDcbService.getRuntimeConfig(detectInput);
      } catch {
        runtime = {};
      }
      let normalizedStatus = null;
      if (result.phone) {
        try {
          normalizedStatus = await universeDcbService.status({
            ...detectInput,
            msisdn: result.phone,
            visitId: result.visitId,
            dcbSource: 'detect',
          });
        } catch {
          normalizedStatus = {
            outcome: 'PARSE_ERROR',
            status: null,
            reason: 'DCB_STATUS_UNAVAILABLE',
          };
        }
      }
      result = decorateUniverseDcbDetectResponse(
        result,
        normalizedStatus,
        runtime,
      );
      const planPage =
        result.nextPage === 'HOME' &&
        (result.dcbOutcome === 'NEW' || result.dcbOutcome === 'PENDING') &&
        result.phone &&
        result.visitId &&
        !isExplicitHomeDestination(
          result.flowContext?.status,
          result.flowContext?.checksubConfig,
        );
      if (planPage && runtime.skipSinglePackPage === true) {
        try {
          const pinned = await universeDcbService.pinSinglePackIfEnabled({
            ...detectInput,
            msisdn: result.phone,
            visitId: result.visitId,
            transactionChannel: 'HE',
            status: result.flowContext?.status,
          });
          if (pinned) {
            result = {
              ...result,
              nextPage: 'OTP',
              subscribed: false,
              isActive: false,
              flowContext: {
                ...result.flowContext,
                ...pinned.flowContext,
                stage: 'PIN_REQUIRED',
              },
            };
          }
        } catch (err) {
          if (err.code !== 'DCB_NO_PACKS' && err.code !== 'DCB_PROVIDER_ERROR') {
            throw err;
          }
          result = {
            ...result,
            nextPage: 'ERROR',
            subscribed: false,
            isActive: false,
            flowContext: {
              ...result.flowContext,
              stage: 'ERROR',
              outcome: 'TERMINAL_FAILURE',
              reason: err.message,
            },
          };
        }
      }
    }

    res.json({
      ...result,
      ...debugFields(allHeaders, resolved, heSource),
    });
  }),

  entry: asyncHandler(async (req, res) => {
    const q = req.query || {};
    const camp = resolveCampidParams(q);
    const data = await flowService.getFlowEntry({
      country: q.country,
      operator: q.operator,
      campid: camp.campid,
      trackingCampid: camp.trackingCampid,
    });
    res.json(data);
  }),

  page: asyncHandler(async (req, res) => {
    const q = req.query || {};
    const allHeaders = { ...(req.headers || {}) };
    const resolved = resolveRequestMsisdn(req.headers, q);
    const attr = resolveAttributionParams(q);
    const camp = resolveCampidParams(q);
    const ipAddress =
      req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // HE debug headers are returned in the JSON body; frontend logs them in the browser.

    const direct =
      q.direct === '1' ||
      q.direct === 'true' ||
      q.direct === true ||
      q.direct === 1;

    const pageInput = {
      country: q.country,
      operator: q.operator,
      campid: camp.campid,
      trackingCampid: camp.trackingCampid,
      pageType: String(q.page || q.step || CampaignPageType.HOME).toUpperCase(),
      phone: resolved.phone,
      visitId: q.visitId ? Number(q.visitId) : undefined,
      pack: q.pack,
      vid: q.vid,
      affId: q.affId || q.aff_id,
      clickId: attr.clickId,
      rcid: attr.rcid,
      landingUrl: q.landingUrl || req.originalUrl || req.url,
      ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      userAgent,
      direct: Boolean(direct),
    };
    let result = await flowService.getPage(pageInput);

    const campaign = await flowService.resolveCampaign(pageInput);
    if (
      flowEngineService.normalizeMode(campaign?.verificationMode) ===
      'UNIVERSE_DCB'
    ) {
      let runtime = {};
      try {
        runtime = await universeDcbService.getRuntimeConfig(pageInput);
      } catch {
        runtime = {};
      }
      result = decorateUniverseDcbPageResponse(
        result,
        resolved.phone || result.variables?.phone,
        runtime,
      );
    }

    res.json({
      ...result,
      ...debugFields(allHeaders, resolved),
    });
  }),

  transition: asyncHandler(async (req, res) => {
    const body = req.body || {};
    const hasVisit = Boolean(body.visitId);
    const rcid = String(
      body.rcid || (!hasVisit ? body.click_id || body.clickId || '' : '') || '',
    ).trim();
    const clickId = String(body.clickId || body.click_id || '').trim();

    const data = await flowService.transition({
      visitId: body.visitId,
      fromPage: body.fromPage,
      action: body.action,
      phone: body.phone,
      planId: body.planId,
      subscribeUrl: '',
      serviceId: body.serviceId,
      subServiceId: body.subServiceId,
      queuePostback:
        body.queuePostback === undefined ? undefined : body.queuePostback,
      country: body.country,
      operator: body.operator,
      campid: body.campid,
      trackingCampid: body.trackingCampid || body.tracking_campid,
      clickId: clickId || undefined,
      rcid: rcid || undefined,
      vid: body.vid,
      affId: body.affId || body.aff_id,
      subscribeRoutes: body.subscribeRoutes || undefined,
    });
    res.json(data);
  }),

  priorityCheck,

  dcbConfig: asyncHandler(async (req, res) => {
    res.json(await universeDcbService.getPublicConfig(dcbInput(req, 'config')));
  }),

  dcbManualCheck: asyncHandler(async (req, res) => {
    res.json(
      await universeDcbService.manualCheck(dcbInput(req, 'manual-check')),
    );
  }),

  dcbPincode: asyncHandler(async (req, res) => {
    res.json(
      await universeDcbService.requestPincode(dcbInput(req, 'pincode')),
    );
  }),

  dcbConfirm: asyncHandler(async (req, res) => {
    res.json(await universeDcbService.confirm(dcbInput(req, 'confirm')));
  }),

  dcbStatus: asyncHandler(async (req, res) => {
    res.json(await universeDcbService.status(dcbInput(req, 'poll')));
  }),

  dcbExposeConfig: asyncHandler(async (req, res) => {
    const data = await universeDcbExposeService.exposeConfig(
      {
        campaignId: req.params.campaignId,
        vendorId: req.params.vendorId,
      },
      req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      {
        requestUrl: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      },
    );
    res.json(data);
  }),

  dcbExposePincode: asyncHandler(async (req, res) => {
    const values = { ...(req.query || {}), ...(req.body || {}) };
    const data = await universeDcbExposeService.exposePincode(
      {
        campaignId: req.params.campaignId,
        vendorId: req.params.vendorId,
        msisdn: values.msisdn || values.phone,
        purchaseTypeId: values.purchaseTypeId || values.purchase_type_id,
        pack: values.pack || values.packKey || values.pack_key,
        transactionChannel:
          values.transactionChannel || values.transaction_channel || 'Wifi',
        serviceId: values.serviceId || values.service_id,
      },
      req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      {
        requestUrl: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      },
    );
    res.json(data);
  }),

  dcbExposeConfirm: asyncHandler(async (req, res) => {
    const values = { ...(req.query || {}), ...(req.body || {}) };
    const data = await universeDcbExposeService.exposeConfirm(
      {
        campaignId: req.params.campaignId,
        vendorId: req.params.vendorId,
        msisdn: values.msisdn || values.phone,
        purchaseTypeId: values.purchaseTypeId || values.purchase_type_id,
        transactionChannel:
          values.transactionChannel || values.transaction_channel || 'Wifi',
        serviceId: values.serviceId || values.service_id,
        pin: values.pin || values.pincode || values.pinCode || values.otp,
        requestId: values.requestId || values.request_id || values.id,
      },
      req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      {
        requestUrl: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      },
    );
    res.json(data);
  }),

  dcbExposeStatus: asyncHandler(async (req, res) => {
    const values = { ...(req.query || {}), ...(req.body || {}) };
    const data = await universeDcbExposeService.exposeStatus(
      {
        campaignId: req.params.campaignId,
        vendorId: req.params.vendorId,
        msisdn: values.msisdn || values.phone,
        serviceId: values.serviceId || values.service_id,
        purchaseTypeId: values.purchaseTypeId || values.purchase_type_id,
        transactionChannel:
          values.transactionChannel || values.transaction_channel || 'Wifi',
      },
      req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      {
        requestUrl: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      },
    );
    res.json(data);
  }),

  dcbExposeScreen: asyncHandler(async (req, res) => {
    const origin = `${req.protocol}://${req.get('host')}`;
    const html = await universeDcbExposeService.exposeScreen({
      campaignId: req.params.campaignId,
      vendorId: req.params.vendorId,
      origin,
      absolute:
        req.query?.absolute === '1' ||
        String(req.query?.absolute || '').toLowerCase() === 'true',
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  }),

  orangeBfCheck: asyncHandler(async (req, res) => {
    return orangeBfExposeService.handleCheckSub(req, res);
  }),

  orangeBfSendOtp: asyncHandler(async (req, res) => {
    return orangeBfExposeService.handleSendOtp(req, res);
  }),

  orangeBfVerifyOtp: asyncHandler(async (req, res) => {
    return orangeBfExposeService.handleVerifyOtp(req, res);
  }),

  orangeBfUnsub: asyncHandler(async (req, res) => {
    return orangeBfExposeService.handleUnsubscribe(req, res);
  }),

  asiacellGetJs: asyncHandler(async (req, res) => {
    const q = req.query || {};
    try {
      const data = await asiacellBeecellService.getJs({
        campaignId: q.campaignId,
        visitId: q.visitId,
        req,
      });
      return res.json(data);
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        error: err.code || 'PROVIDER_UNAVAILABLE',
        message: err.message,
      });
    }
  }),

  asiacellSendPin: asyncHandler(async (req, res) => {
    const body = req.body || {};
    try {
      const data = await asiacellBeecellService.sendPin({
        campaignId: body.campaignId,
        visitId: body.visitId,
        msisdn: body.msisdn,
        trackerRequestId: body.trackerRequestId,
        antiFrauduniqId: body.antiFrauduniqId,
        req,
      });
      return res.json(data);
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        error: err.code || 'PROVIDER_UNAVAILABLE',
        message: err.message,
      });
    }
  }),

  asiacellVerifyPin: asyncHandler(async (req, res) => {
    const body = req.body || {};
    try {
      const data = await asiacellBeecellService.verifyPin({
        campaignId: body.campaignId,
        visitId: body.visitId,
        msisdn: body.msisdn,
        pin: body.pin,
        pinRequestId: body.pinRequestId,
        req,
      });
      return res.json(data);
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        error: err.code || 'PROVIDER_UNAVAILABLE',
        message: err.message,
      });
    }
  }),

  asiacellInfo: asyncHandler(async (req, res) => {
    const q = req.query || {};
    try {
      const data = await asiacellBeecellService.getSubscriberInfo({
        campaignId: q.campaignId,
        visitId: q.visitId,
        msisdn: q.msisdn,
        req,
      });
      return res.json(data);
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        error: err.code || 'PROVIDER_UNAVAILABLE',
        message: err.message,
      });
    }
  }),

  asiacellExposeGetJs: asyncHandler(async (req, res) => {
    return asiacellBeecellExposeService.handleGetJs(req, res);
  }),

  asiacellExposeSendPin: asyncHandler(async (req, res) => {
    return asiacellBeecellExposeService.handleSendPin(req, res);
  }),

  asiacellExposeVerifyPin: asyncHandler(async (req, res) => {
    return asiacellBeecellExposeService.handleVerifyPin(req, res);
  }),

  asiacellExposeInfo: asyncHandler(async (req, res) => {
    return asiacellBeecellExposeService.handleInfo(req, res);
  }),

  callback: asyncHandler(async (req, res) => {
    const idempotencyKey = req.headers?.['idempotency-key']
      ? String(req.headers['idempotency-key']).trim()
      : '';
    if (idempotencyKey) {
      const acquired = await redisService.setNx(
        `callback:idempotency:${idempotencyKey}`,
        '1',
        86400 * 7,
      );
      if (acquired === false) {
        return res.json({
          success: true,
          deduplicated: true,
          idempotencyKey,
        });
      }
      if (acquired == null) {
        const { claimCallbackIdempotency } = await import(
          '../partners/helpers/callback-idempotency.js'
        );
        const claimed = await claimCallbackIdempotency(idempotencyKey);
        if (!claimed) {
          return res.json({
            success: true,
            deduplicated: true,
            idempotencyKey,
          });
        }
      }
    }
    const q = {
      ...(req.query || {}),
      ...(req.body || {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    };
    const data = await postbackService.processOperatorCallback(q);
    res.json(data);
  }),

  registerPostback: asyncHandler(async (req, res) => {
    const body = req.body || {};
    const data = await postbackService.registerPending({
      visitId: body.visitId,
      msisdn: body.msisdn || body.phone,
      campaignId: body.campaignId,
      campid: body.campid || body.camp,
      trackingCampid: body.trackingCampid || body.tracking_campid,
      clickId: body.clickId || body.click_id,
      rcid: body.rcid,
      vendorId: body.vendorId,
      affiliateId: body.affiliateId,
      offerCode: body.offerCode || body.offer,
    });
    res.json(data);
  }),
};
