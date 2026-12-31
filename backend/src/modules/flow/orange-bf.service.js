import { getRepository } from '../../database/index.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { ApiConfig } from '../../database/entities/api-config.entity.js';
import { ApiCallType } from '../../database/entities/api-call-log.entity.js';
import { Visit } from '../../database/entities/visit.entity.js';
import { CampaignTracking } from '../../database/entities/campaign-tracking.entity.js';
import {
  ConversionPostback,
  ConversionPostbackStatus,
} from '../../database/entities/conversion-postback.entity.js';
import { redisService } from '../../common/services/redis.service.js';
import { apiCallLogService } from './api-call-log.service.js';
import { postbackService } from '../partners/postback.service.js';
import { affiliateRcidFromVisit } from '../partners/helpers/postback-template.js';
import { resolveApprovalHold } from '../otp/helpers/approval-control.js';
import { orangeBfProvider, ORANGE_BF_DEFAULTS } from './orange-bf.provider.js';
import { ORANGE_BF_OUTCOMES } from './helpers/orange-bf-normalizer.js';
import { interpretChecksubResponse } from './helpers/checksub-rules.js';
import { analyticsService } from '../analytics/analytics.service.js';
import { VisitEventType } from '../../database/entities/visit-event.entity.js';
import { scheduleDelayedChecksub } from './delayed-checksub.worker.js';

const cleanPhone = (val) => String(val || '').replace(/\D/g, '');

const localMsisdn = (val) => {
  const digits = cleanPhone(val);
  if (digits.startsWith('226') && digits.length > 8) return digits.slice(3);
  return digits;
};

export const sameOrangeBfMsisdn = (left, right) => {
  const a = localMsisdn(left);
  const b = localMsisdn(right);
  return Boolean(a && b && a === b);
};

const isOrangeBfTestMsisdn = (phone) => {
  const digits = cleanPhone(phone);
  if (!digits) return false;
  if (process.env.BYPASS_ORANGE_BF_DUPLICATE_CHECK === 'true') return true;
  const configured = String(process.env.TEST_POSTBACK_MSISDNS || '')
    .split(',')
    .map((s) => cleanPhone(s))
    .filter(Boolean);
  const defaultTestNumbers = ['66649028'];
  const local =
    digits.startsWith('226') && digits.length > 8 ? digits.slice(3) : digits;
  return (
    defaultTestNumbers.includes(digits) ||
    defaultTestNumbers.includes(local) ||
    configured.includes(digits) ||
    configured.includes(local)
  );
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

const resolveVendorForPostback = async (vendorId, visit) => {
  if (vendorId) return parseInt(vendorId, 10);
  if (visit?.vendorId) return visit.vendorId;
  return null;
};

const skipPostback = (reason) => ({
  status: 'skipped',
  held: false,
  skipped: true,
  reason,
  payoutPercent: null,
  seq: null,
  id: null,
});

const loadBoundVisit = async ({ visitId, campaignId, vendorId, msisdn }) => {
  const parsedVisitId = visitId ? parseInt(visitId, 10) : null;
  if (!parsedVisitId) return { visit: null, reason: 'VISIT_REQUIRED' };

  const visit = await getRepository(Visit).findOne({
    where: { id: parsedVisitId },
  });
  if (!visit) return { visit: null, reason: 'VISIT_NOT_FOUND' };
  if (campaignId && Number(visit.campaignId) !== Number(campaignId)) {
    return { visit: null, reason: 'VISIT_CAMPAIGN_MISMATCH' };
  }
  if (vendorId && visit.vendorId && Number(visit.vendorId) !== Number(vendorId)) {
    return { visit: null, reason: 'VISIT_VENDOR_MISMATCH' };
  }
  if (visit.phone && msisdn && !sameOrangeBfMsisdn(visit.phone, msisdn)) {
    return { visit: null, reason: 'VISIT_MSISDN_MISMATCH' };
  }
  return { visit, reason: null };
};

const decideOrangeBfPayout = async ({ campaign, visit, vendorId }) => {
  const resolvedVendorId = await resolveVendorForPostback(vendorId, visit);
  let tracking = null;
  if (resolvedVendorId) {
    tracking = await getRepository(CampaignTracking).findOne({
      where: {
        campaignId: campaign.id,
        vendorId: resolvedVendorId,
        active: true,
      },
    });
  }

  const decision = await resolveApprovalHold({
    campaignId: campaign.id,
    vendorId: resolvedVendorId,
    payoutPercent: tracking?.payoutPercent,
    decisionKey: visit?.clickId || (visit?.id ? String(visit.id) : ''),
  });

  return { resolvedVendorId, tracking, decision };
};

const queueOrangeBfPostback = async ({
  campaign,
  visitId,
  vendorId,
  msisdn,
  fireImmediate = true,
}) => {
  const bound = await loadBoundVisit({
    visitId,
    campaignId: campaign.id,
    vendorId,
    msisdn,
  });
  if (!bound.visit) {
    console.warn(
      `[OrangeBf] Skip vendor postback (${bound.reason}) campaign=${campaign.id} visit=${visitId || '-'} msisdn=${msisdn || '-'}`,
    );
    return skipPostback(bound.reason);
  }

  const visit = bound.visit;
  const { resolvedVendorId, decision } = await decideOrangeBfPayout({
    campaign,
    visit,
    vendorId,
  });
  if (!resolvedVendorId) {
    console.warn(
      `[OrangeBf] Skip vendor postback (VENDOR_REQUIRED) campaign=${campaign.id} visit=${visit.id}`,
    );
    return skipPostback('VENDOR_REQUIRED');
  }

  const held = Boolean(decision.held) || fireImmediate === false;
  const isTest = isOrangeBfTestMsisdn(msisdn);
  const queued = await postbackService.registerPending({
    visitId: visit.id,
    msisdn,
    campaignId: campaign.id,
    vendorId: resolvedVendorId,
    clickId: visit.clickId || '',
    rcid: affiliateRcidFromVisit(visit),
    campid: visit.campid || '',
    trackingCampid: visit.trackingCampid || campaign.trackingId || '',
    keepIfSent: !isTest,
    forceFire: isTest && !held,
    fireImmediate: !held,
  });

  if (held && queued?.id) {
    const repo = getRepository(ConversionPostback);
    const row = await repo.findOne({ where: { id: queued.id } });
    if (row && row.status !== ConversionPostbackStatus.SENT) {
      row.status = ConversionPostbackStatus.SKIPPED;
      row.errorMessage = decision.held
        ? `Payout hold — vendor cut ${100 - decision.payoutPercent}% (seq ${decision.seq})`
        : 'Vendor conversion withheld — success was not shown for this MSISDN';
      await repo.save(row);
    }
    await apiCallLogService.record({
      visitId: visit.id,
      campaignId: campaign.id,
      msisdn,
      rcid: row?.rcid || visit?.rcid || null,
      clickId: row?.clickId || visit?.clickId || null,
      vendorId: resolvedVendorId,
      callType: ApiCallType.VENDOR_POSTBACK,
      requestUrl: row?.postbackUrl || '',
      requestBody: JSON.stringify({
        skipped: true,
        reason: decision.held ? 'payout_hold' : 'not_shown_to_vendor',
        payoutPercent: decision.payoutPercent,
        seq: decision.seq,
        postbackId: queued.id,
        vendorId: resolvedVendorId,
        msisdn,
      }),
      success: false,
      errorMessage: decision.held
        ? `payout hold (${decision.payoutPercent}%)`
        : 'success not shown to vendor',
      statusLabel: 'SKIPPED',
    });
    return {
      id: queued.id,
      status: ConversionPostbackStatus.SKIPPED,
      held: true,
      payoutPercent: decision.payoutPercent,
      seq: decision.seq,
    };
  }

  return {
    id: queued?.id || null,
    status: queued?.status || (queued?.skipped ? 'skipped' : 'pending'),
    held: false,
    payoutPercent: decision.payoutPercent,
    seq: decision.seq,
  };
};

export const createOrangeBfService = () => {
  const getCampaign = async (campaignId) => {
    if (!campaignId) return null;
    return getRepository(Campaign).findOne({ where: { id: parseInt(campaignId, 10) } });
  };

  const getApiConfig = async (campaignId) => {
    if (!campaignId) return null;
    return getRepository(ApiConfig).findOne({ where: { campaignId: parseInt(campaignId, 10) } });
  };

  const parseProviderConfig = (apiConfig) => {
    if (!apiConfig) return { ...ORANGE_BF_DEFAULTS };
    try {
      const headersParsed = safeParseJson(apiConfig.headersJson);
      const otpConfigParsed = safeParseJson(apiConfig.otpConfigJson);

      const merged = { ...headersParsed, ...otpConfigParsed };

      let baseUrl = ORANGE_BF_DEFAULTS.baseUrl;
      if (merged.baseUrl) {
        baseUrl = merged.baseUrl;
      } else if (apiConfig.sendUrl) {
        try {
          baseUrl = new URL(apiConfig.sendUrl).origin;
        } catch {
          baseUrl = ORANGE_BF_DEFAULTS.baseUrl;
        }
      }

      return {
        baseUrl,
        otpCooldownMessage: merged.otpCooldownMessage,
        otpBlockedMessage: merged.otpBlockedMessage,
        otpUnavailableMessage: merged.otpUnavailableMessage,
        sendUrl: merged.sendUrl || apiConfig.sendUrl || null,
        sendMethod: (merged.sendMethod || merged.method || 'GET').toUpperCase(),
        sendHeadersJson: merged.sendHeadersJson || merged.headersJson || apiConfig.headersJson || null,
        sendBodyJson: merged.sendBodyJson || merged.bodyJson || merged.body || null,

        verifyUrl: merged.verifyUrl || apiConfig.verifyUrl || null,
        verifyMethod: (merged.verifyMethod || 'GET').toUpperCase(),
        verifyHeadersJson: merged.verifyHeadersJson || merged.headersJson || apiConfig.headersJson || null,
        verifyBodyJson: merged.verifyBodyJson || merged.verifyBody || null,

        checksubUrl: merged.checksubUrl || apiConfig.subscriptionApi || null,
        checksubMethod: (merged.checksubMethod || 'GET').toUpperCase(),
        checksubHeadersJson: merged.checksubHeadersJson || merged.headersJson || apiConfig.headersJson || null,
        checksubBodyJson: merged.checksubBodyJson || null,

        unsubUrl: merged.unsubUrl || null,
        unsubMethod: (merged.unsubMethod || 'GET').toUpperCase(),
        unsubHeadersJson: merged.unsubHeadersJson || merged.headersJson || apiConfig.headersJson || null,
        unsubBodyJson: merged.unsubBodyJson || null,

        syncUrl: merged.syncUrl || null,
        syncMethod: (merged.syncMethod || 'GET').toUpperCase(),
        syncHeadersJson: merged.syncHeadersJson || merged.headersJson || apiConfig.headersJson || null,
        syncBodyJson: merged.syncBodyJson || null,
        syncEnabled: merged.syncEnabled !== undefined ? Boolean(merged.syncEnabled) : true,
        syncServiceId: merged.syncServiceId || null,
        syncSubServiceId: merged.syncSubServiceId || null,
        syncReqType: merged.syncReqType !== undefined ? merged.syncReqType : 1,
        syncCpId: merged.syncCpId || null,
        syncChannel: merged.syncChannel || null,
        syncCountry: merged.syncCountry || null,
        syncOperator: merged.syncOperator || null,

        serviceId: merged.serviceId || ORANGE_BF_DEFAULTS.serviceId,
        subServiceId: merged.subServiceId || ORANGE_BF_DEFAULTS.subServiceId,
        cpId: merged.cpId || ORANGE_BF_DEFAULTS.cpId,
        channel: merged.channel || ORANGE_BF_DEFAULTS.channel,
        country: merged.country || ORANGE_BF_DEFAULTS.country,
        operator: merged.operator || ORANGE_BF_DEFAULTS.operator,
        language: merged.language || ORANGE_BF_DEFAULTS.language,
        successKey: merged.successKey || apiConfig.successKey || 'responseCode',
        successValue: merged.successValue !== undefined ? String(merged.successValue) : (apiConfig.successValue || '0'),
        timeoutMs: Number(merged.timeoutMs) || ORANGE_BF_DEFAULTS.timeoutMs,
      };
    } catch {
      return { ...ORANGE_BF_DEFAULTS };
    }
  };

  return {
    startOrCheckSub: async ({ phone, campaignId, visitId, vendorId, language = '_E' }) => {
      const msisdn = cleanPhone(phone);
      if (!msisdn) {
        return { success: false, error: 'MSISDN is required' };
      }

      let resolvedVendorId = vendorId ? parseInt(vendorId, 10) : null;
      if (!resolvedVendorId && visitId) {
        try {
          const v = await getRepository(Visit).findOne({
            where: { id: parseInt(visitId, 10) },
            select: ['id', 'vendorId'],
          });
          if (v?.vendorId) resolvedVendorId = v.vendorId;
        } catch {}
      }

      const campaign = await getCampaign(campaignId);
      const apiConfig = await getApiConfig(campaignId);
      const config = parseProviderConfig(apiConfig);
      const context = {
        campaignId: campaign?.id ? String(campaign.id) : '',
        campaignName: campaign?.name || '',
        visitId: visitId ? String(visitId) : '',
        vendorId: resolvedVendorId ? String(resolvedVendorId) : '',
      };

      // 1. Run CheckSub first to see if user is already an active subscriber
      const checkResult = await orangeBfProvider.checkSubscription({
        msisdn,
        serviceId: config.serviceId,
        subServiceId: config.subServiceId,
        cpId: config.cpId,
        channel: config.channel,
        country: config.country,
        operator: config.operator,
        context,
        config,
      });

      await apiCallLogService.record({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: campaign?.id || null,
        vendorId: resolvedVendorId,
        msisdn,
        callType: ApiCallType.ORANGE_BF_CHECKSUB || 'orange_bf_checksub',
        requestUrl: checkResult.requestUrl,
        requestBody: checkResult.requestBody ? (typeof checkResult.requestBody === 'string' ? checkResult.requestBody : JSON.stringify(checkResult.requestBody)) : JSON.stringify(checkResult.requestParams || { msisdn, serviceId: config.serviceId }),
        responseStatus: checkResult.httpStatus,
        responseBody: checkResult.rawResponse,
        success: checkResult.success,
        errorMessage: checkResult.success ? null : checkResult.responseMessage,
        statusLabel: checkResult.outcome,
      });

      // Check if user configured custom Checksub Rules in the modal UI!
      const customRules = interpretChecksubResponse(
        checkResult.rawResponse,
        apiConfig?.checksubConfigJson,
      );

      let isSubscriberActive = checkResult.outcome === ORANGE_BF_OUTCOMES.ACTIVE;
      let forwardUrl = campaign?.successUrl || campaign?.landingUrl || null;

      if (customRules?.matched) {
        if (customRules.go === 'external' && customRules.url) {
          forwardUrl = customRules.url;
          isSubscriberActive = true;
        } else if (customRules.go === 'page') {
          isSubscriberActive = true;
        }
      }

      // If already active subscriber -> Auto-forward to successUrl / Content Portal!
      if (isSubscriberActive) {
        return {
          success: true,
          status: ORANGE_BF_OUTCOMES.ACTIVE,
          isSubscribed: true,
          forwardUrl,
          transactionId: checkResult.transactionId,
          message: 'Subscriber is already active. Redirecting to service...',
        };
      }

      // 2. Inactive / Not found -> Generate Auth OTP via SMS
      const otpResult = await orangeBfProvider.generateAuthOtp({
        msisdn,
        language: language || config.language || '_E',
        serviceId: config.serviceId,
        subServiceId: config.subServiceId,
        cpId: config.cpId,
        channel: config.channel,
        country: config.country,
        operator: config.operator,
        context,
        config,
      });

      await apiCallLogService.record({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: campaign?.id || null,
        vendorId: resolvedVendorId,
        msisdn,
        callType: ApiCallType.ORANGE_BF_OTP_SEND || 'orange_bf_otp_send',
        requestUrl: otpResult.requestUrl,
        requestBody: otpResult.requestBody ? (typeof otpResult.requestBody === 'string' ? otpResult.requestBody : JSON.stringify(otpResult.requestBody)) : JSON.stringify(otpResult.requestParams || { msisdn, language: language || config.language || '_E' }),
        responseStatus: otpResult.httpStatus,
        responseBody: otpResult.rawResponse,
        success: otpResult.success,
        errorMessage: otpResult.success ? null : otpResult.responseMessage,
        statusLabel: otpResult.outcome,
      });

      if (!otpResult.success) {
        if (visitId) {
          try {
            await analyticsService.logEvent(
              parseInt(visitId, 10),
              VisitEventType.OTP_SEND,
              {
                source: 'orange_bf',
                phone: msisdn,
                success: false,
                responseCode: otpResult.responseCode ?? null,
                transactionId: otpResult.transactionId || null,
                error: otpResult.responseMessage || 'Failed to send OTP',
              },
            );
          } catch {}
        }
        return {
          success: false,
          status: otpResult.outcome,
          responseCode: otpResult.responseCode,
          error: otpResult.responseMessage || 'Failed to send OTP',
          transactionId: otpResult.transactionId,
        };
      }

      // Extract chained identifiers & cache session state in Redis
      const raw = otpResult.rawResponse || {};
      const chainedId = String(
        otpResult.transactionId ||
        raw.transactionId ||
        raw.transaction_id ||
        raw.requestId ||
        raw.request_id ||
        raw.referenceId ||
        raw.reference_id ||
        raw.token ||
        raw.sessionId ||
        raw.session_id ||
        raw.otpId ||
        raw.otp_id ||
        raw.id ||
        ''
      );

      const cachePayload = {
        msisdn,
        transactionId: chainedId,
        requestId: chainedId,
        referenceId: chainedId,
        token: raw.token || chainedId,
        sessionId: raw.sessionId || raw.session_id || chainedId,
        rawResponse: raw,
        timestamp: Date.now(),
      };

      if (visitId) {
        try {
          await redisService.set(
            `orange_bf:${visitId}`,
            JSON.stringify(cachePayload),
            900,
          );
        } catch {
          // Redis cache optional
        }
        try {
          await analyticsService.logEvent(
            parseInt(visitId, 10),
            VisitEventType.OTP_SEND,
            {
              source: 'orange_bf',
              phone: msisdn,
              success: true,
              responseCode: otpResult.responseCode ?? null,
              transactionId: chainedId,
            },
          );
        } catch {}
      }
      if (campaign?.id && msisdn) {
        try {
          await redisService.set(
            `orange_bf:${campaign.id}:${msisdn}`,
            JSON.stringify(cachePayload),
            900,
          );
        } catch {
          // Redis cache optional
        }
      }

      return {
        success: true,
        status: ORANGE_BF_OUTCOMES.OTP_SENT,
        responseCode: otpResult.responseCode,
        transactionId: chainedId,
        message: 'OTP generated and sent successfully',
      };
    },

    verifyOtp: async ({
      phone,
      otp,
      campaignId,
      visitId,
      vendorId,
      notifyVendor = true,
    }) => {
      const msisdn = cleanPhone(phone);
      if (!msisdn || !otp) {
        return { success: false, error: 'Phone and OTP are required' };
      }

      let resolvedVendorId = vendorId ? parseInt(vendorId, 10) : null;
      if (!resolvedVendorId && visitId) {
        try {
          const v = await getRepository(Visit).findOne({
            where: { id: parseInt(visitId, 10) },
            select: ['id', 'vendorId'],
          });
          if (v?.vendorId) resolvedVendorId = v.vendorId;
        } catch {}
      }

      const campaign = await getCampaign(campaignId);
      const apiConfig = await getApiConfig(campaignId);
      const config = parseProviderConfig(apiConfig);

      // Retrieve cached session chaining values
      let cachedData = {};
      if (visitId) {
        try {
          const raw = await redisService.get(`orange_bf:${visitId}`);
          if (raw) cachedData = safeParseJson(raw);
        } catch {}
      }
      if (!cachedData.transactionId && campaign?.id && msisdn) {
        try {
          const raw = await redisService.get(`orange_bf:${campaign.id}:${msisdn}`);
          if (raw) cachedData = safeParseJson(raw);
        } catch {}
      }

      const context = {
        campaignId: campaign?.id ? String(campaign.id) : '',
        campaignName: campaign?.name || '',
        visitId: visitId ? String(visitId) : '',
        vendorId: resolvedVendorId ? String(resolvedVendorId) : '',
        ...cachedData,
      };

      const verifyResult = await orangeBfProvider.validateAuthOtp({
        msisdn,
        otp: String(otp).trim(),
        transactionId: cachedData.transactionId || '',
        requestId: cachedData.requestId || cachedData.transactionId || '',
        referenceId: cachedData.referenceId || cachedData.transactionId || '',
        token: cachedData.token || '',
        sessionId: cachedData.sessionId || '',
        context,
        config,
      });

      await apiCallLogService.record({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: campaign?.id || null,
        vendorId: resolvedVendorId,
        msisdn,
        callType: ApiCallType.ORANGE_BF_OTP_VERIFY || 'orange_bf_otp_verify',
        requestUrl: verifyResult.requestUrl,
        requestBody: verifyResult.requestBody ? (typeof verifyResult.requestBody === 'string' ? verifyResult.requestBody : JSON.stringify(verifyResult.requestBody)) : JSON.stringify(verifyResult.requestParams || { msisdn, otp: String(otp).trim() }),
        responseStatus: verifyResult.httpStatus,
        responseBody: verifyResult.rawResponse,
        success: verifyResult.success,
        errorMessage: verifyResult.success ? null : verifyResult.responseMessage,
        statusLabel: verifyResult.outcome,
      });

      if (!verifyResult.success) {
        if (visitId) {
          try {
            await analyticsService.logEvent(
              parseInt(visitId, 10),
              VisitEventType.OTP_VERIFY,
              {
                source: 'orange_bf',
                phone: msisdn,
                success: false,
                responseCode: verifyResult.responseCode ?? null,
                error: verifyResult.responseMessage || 'OTP validation failed',
              },
            );
          } catch {}
        }
        return {
          success: false,
          status: verifyResult.outcome,
          responseCode: verifyResult.responseCode,
          error: verifyResult.responseMessage || 'OTP validation failed',
          transactionId: verifyResult.transactionId || cachedData.transactionId || null,
        };
      }

      // Trigger Subscription Engine Sync on OTP verify success if enabled
      let syncResult = null;
      const isSyncEnabled =
        config.syncEnabled !== false &&
        config.syncEnabled !== 'false' &&
        config.syncEnabled !== 0 &&
        config.syncEnabled !== '0';

      if (isSyncEnabled) {
        try {
          syncResult = await orangeBfProvider.syncSubscription({
            msisdn,
            subServiceId: config.syncSubServiceId || config.subServiceId,
            serviceId: config.syncServiceId || config.serviceId,
            cpId: config.syncCpId || config.cpId,
            channel: config.syncChannel || config.channel,
            country: config.syncCountry || config.country,
            operator: config.syncOperator || config.operator,
            reqType: config.syncReqType != null ? config.syncReqType : 1,
            context,
            config,
          });

          await apiCallLogService.record({
            visitId: visitId ? parseInt(visitId, 10) : null,
            campaignId: campaign?.id || null,
            vendorId: resolvedVendorId,
            msisdn,
            callType: ApiCallType.ORANGE_BF_SYNC || 'orange_bf_sync',
            requestUrl: syncResult.requestUrl,
            requestBody: syncResult.requestBody
              ? (typeof syncResult.requestBody === 'string' ? syncResult.requestBody : JSON.stringify(syncResult.requestBody))
              : (syncResult.requestParams ? JSON.stringify(syncResult.requestParams) : null),
            responseStatus: syncResult.httpStatus,
            responseBody: syncResult.rawResponse,
            success: syncResult.success,
            errorMessage: syncResult.success ? null : syncResult.responseMessage || 'Subscription sync failed',
            statusLabel: syncResult.outcome || (syncResult.success ? 'SUCCESS' : 'FAILED'),
          });

          if (visitId) {
            try {
              await analyticsService.logEvent(
                parseInt(visitId, 10),
                VisitEventType.ORANGE_BF_SYNC || 'ORANGE_BF_SYNC',
                {
                  source: 'orange_bf',
                  success: syncResult.success,
                  responseCode: syncResult.responseCode,
                  httpStatus: syncResult.httpStatus,
                  serviceId: config.syncServiceId || config.serviceId,
                  subServiceId: config.syncSubServiceId || config.subServiceId,
                },
              );
            } catch {}
          }
        } catch (syncErr) {
          console.warn('[OrangeBf] Failed to trigger subscription sync:', syncErr.message);
          try {
            await apiCallLogService.record({
              visitId: visitId ? parseInt(visitId, 10) : null,
              campaignId: campaign?.id || null,
              vendorId: resolvedVendorId,
              msisdn,
              callType: ApiCallType.ORANGE_BF_SYNC || 'orange_bf_sync',
              requestUrl: config.syncUrl || `${(config.baseUrl || '').replace(/\/$/, '')}/Subs_Engine/subscription/sync`,
              responseStatus: null,
              success: false,
              errorMessage: syncErr.message,
              statusLabel: 'ERROR',
            });
          } catch {}
        }
      }

      // Orange BF has no operator billing callback. WAP fires vendor CPA on OTP
      // success after payout %. API expose decides later, and only fires when
      // that vendor was shown success for this same MSISDN.
      let postbackStatus = null;
      let payoutHeld = false;
      let payoutPercent = null;
      let queuedPostbackId = null;
      if (campaign) {
        try {
          if (notifyVendor) {
            const queued = await queueOrangeBfPostback({
              campaign,
              visitId,
              vendorId: resolvedVendorId,
              msisdn,
            });
            postbackStatus = queued.status;
            payoutHeld = Boolean(queued.held);
            payoutPercent = queued.payoutPercent ?? null;
            queuedPostbackId = queued.id || null;
          } else {
            const bound = await loadBoundVisit({
              visitId,
              campaignId: campaign.id,
              vendorId: resolvedVendorId,
              msisdn,
            });
            if (bound.visit) {
              const decided = await decideOrangeBfPayout({
                campaign,
                visit: bound.visit,
                vendorId: resolvedVendorId,
              });
              payoutHeld = Boolean(decided.decision.held);
              payoutPercent = decided.decision.payoutPercent ?? null;
            } else {
              payoutHeld = true;
            }
          }
        } catch (e) {
          console.warn('[OrangeBf] Failed to queue postback:', e.message);
        }
      }

      if (notifyVendor) {
        // Schedule 30-min delayed checksub — no operator billing callback in Orange BF,
        // so we verify subscription status after the provisioning window.
        try {
          await scheduleDelayedChecksub({
            postbackId: queuedPostbackId,
            msisdn,
            campaignId: campaign?.id || (campaignId ? parseInt(campaignId, 10) : null),
            delayMinutes: 30,
          });
        } catch (schedErr) {
          // Non-critical — log but do not fail the OTP verify response
          console.warn('[OrangeBf] Failed to schedule delayed checksub:', schedErr.message);
        }
      }

      if (visitId) {
        try {
          await analyticsService.logEvent(
            parseInt(visitId, 10),
            VisitEventType.OTP_VERIFY,
            {
              source: 'orange_bf',
              phone: msisdn,
              success: true,
              held: payoutHeld,
              payoutPercent,
              postbackStatus,
            },
          );
        } catch {
          // Session Detail still has api_call_logs
        }
      }

      const forwardUrl = campaign?.successUrl || campaign?.landingUrl || null;

      return {
        success: true,
        status: ORANGE_BF_OUTCOMES.SUCCESS,
        responseCode: verifyResult.responseCode,
        transactionId: verifyResult.transactionId || cachedData.transactionId || null,
        forwardUrl,
        postbackStatus,
        payoutHeld,
        payoutPercent,
        message: 'OTP validated successfully',
      };
    },

    checkSub: async ({ phone, campaignId, visitId, vendorId }) => {
      const msisdn = cleanPhone(phone);
      let resolvedVendorId = vendorId ? parseInt(vendorId, 10) : null;
      if (!resolvedVendorId && visitId) {
        try {
          const v = await getRepository(Visit).findOne({
            where: { id: parseInt(visitId, 10) },
            select: ['id', 'vendorId'],
          });
          if (v?.vendorId) resolvedVendorId = v.vendorId;
        } catch {}
      }

      const apiConfig = await getApiConfig(campaignId);
      const config = parseProviderConfig(apiConfig);
      const context = {
        campaignId: campaignId ? String(campaignId) : '',
        visitId: visitId ? String(visitId) : '',
        vendorId: resolvedVendorId ? String(resolvedVendorId) : '',
      };

      const checkResult = await orangeBfProvider.checkSubscription({
        msisdn,
        serviceId: config.serviceId,
        subServiceId: config.subServiceId,
        cpId: config.cpId,
        channel: config.channel,
        country: config.country,
        operator: config.operator,
        context,
        config,
      });

      await apiCallLogService.record({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: campaignId ? parseInt(campaignId, 10) : null,
        vendorId: resolvedVendorId,
        msisdn,
        callType: ApiCallType.ORANGE_BF_CHECKSUB || 'orange_bf_checksub',
        requestUrl: checkResult.requestUrl,
        requestBody: checkResult.requestBody ? (typeof checkResult.requestBody === 'string' ? checkResult.requestBody : JSON.stringify(checkResult.requestBody)) : JSON.stringify(checkResult.requestParams || { msisdn, serviceId: config.serviceId }),
        responseStatus: checkResult.httpStatus,
        responseBody: checkResult.rawResponse,
        success: checkResult.success,
        errorMessage: checkResult.success ? null : checkResult.responseMessage,
        statusLabel: checkResult.outcome,
      });

      return checkResult;
    },

    settleVendorConversion: async ({
      campaignId,
      visitId,
      vendorId,
      phone,
      shownToVendor = false,
    }) => {
      const campaign = await getCampaign(campaignId);
      const msisdn = cleanPhone(phone);
      if (!campaign || !msisdn) {
        return skipPostback('CAMPAIGN_OR_MSISDN_REQUIRED');
      }

      const queued = await queueOrangeBfPostback({
        campaign,
        visitId,
        vendorId,
        msisdn,
        fireImmediate: Boolean(shownToVendor),
      });

      try {
        await scheduleDelayedChecksub({
          postbackId: queued.id || null,
          msisdn,
          campaignId: campaign.id,
          delayMinutes: 30,
        });
      } catch (schedErr) {
        console.warn('[OrangeBf] Failed to schedule delayed checksub:', schedErr.message);
      }

      return queued;
    },

    unsubscribe: async ({ phone, campaignId, visitId, vendorId }) => {
      const msisdn = cleanPhone(phone);
      let resolvedVendorId = vendorId ? parseInt(vendorId, 10) : null;
      if (!resolvedVendorId && visitId) {
        try {
          const v = await getRepository(Visit).findOne({
            where: { id: parseInt(visitId, 10) },
            select: ['id', 'vendorId'],
          });
          if (v?.vendorId) resolvedVendorId = v.vendorId;
        } catch {}
      }

      const apiConfig = await getApiConfig(campaignId);
      const config = parseProviderConfig(apiConfig);
      const context = {
        campaignId: campaignId ? String(campaignId) : '',
        visitId: visitId ? String(visitId) : '',
        vendorId: resolvedVendorId ? String(resolvedVendorId) : '',
      };

      const unsubResult = await orangeBfProvider.unsubscribe({
        msisdn,
        serviceId: config.serviceId,
        context,
        config,
      });

      await apiCallLogService.record({
        visitId: visitId ? parseInt(visitId, 10) : null,
        campaignId: campaignId ? parseInt(campaignId, 10) : null,
        vendorId: resolvedVendorId,
        msisdn,
        callType: ApiCallType.ORANGE_BF_UNSUB || 'orange_bf_unsub',
        requestUrl: unsubResult.requestUrl,
        requestBody: unsubResult.requestBody ? (typeof unsubResult.requestBody === 'string' ? unsubResult.requestBody : JSON.stringify(unsubResult.requestBody)) : JSON.stringify(unsubResult.requestParams || { msisdn, serviceId: config.serviceId }),
        responseStatus: unsubResult.httpStatus,
        responseBody: unsubResult.rawResponse,
        success: unsubResult.success,
        errorMessage: unsubResult.success ? null : unsubResult.responseMessage,
        statusLabel: unsubResult.outcome,
      });

      return unsubResult;
    },
  };
};

export const orangeBfService = createOrangeBfService();
