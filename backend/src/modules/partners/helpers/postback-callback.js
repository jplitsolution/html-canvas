import { getRepository } from '../../../database/index.js';
import { Vendor } from '../../../database/entities/vendor.entity.js';
import { Campaign } from '../../../database/entities/campaign.entity.js';
import { CampaignTracking } from '../../../database/entities/campaign-tracking.entity.js';
import {
  ConversionPostbackStatus,
} from '../../../database/entities/conversion-postback.entity.js';
import { VisitEventType } from '../../../database/entities/visit-event.entity.js';
import { ApiCallType } from '../../../database/entities/api-call-log.entity.js';
import { appendPostbackHitSafe } from './postback-day-report-file.js';
import {
  describeVendorFireDecision,
  parseOperatorStatus,
} from './operator-callback-status.js';
import { resolveApprovalHold as defaultResolveApprovalHold } from '../../otp/helpers/approval-control.js';
import { parsePayoutPercent } from '../../otp/helpers/payout.js';

const maskPhone = (phone) => {
  if (!phone) return undefined;
  return String(phone).trim();
};

const serializeBody = (data) => {
  if (data == null) return null;
  try {
    return typeof data === 'string' ? data : JSON.stringify(data);
  } catch {
    return String(data);
  }
};

const callAnalytics = async (method, ...args) => {
  const { analyticsService } = await import('../../analytics/analytics.service.js');
  return analyticsService[method](...args);
};

export const parseCallbackClickId = (query = {}) =>
  String(
    query.click_id ||
      query.clickId ||
      query.ext_id ||
      query.extId ||
      '',
  ).trim();

export const parseCallbackMsisdn = (query = {}) =>
  String(query.msisdn || query.phone || '').replace(/\D/g, '');

const parseCallbackField = (query = {}, ...keys) => {
  for (const key of keys) {
    const raw = query?.[key];
    if (raw != null && String(raw).trim() !== '') {
      return String(raw).trim().slice(0, 64);
    }
  }
  return null;
};

export const createPostbackCallback = (deps) => {
  const {
    getPostbackRepo,
    getVisitRepo,
    getVendorRepo = () => getRepository(Vendor),
    getCampaignRepo = () => getRepository(Campaign),
    getTrackingRepo = () => getRepository(CampaignTracking),
    logApiCall,
    registerPending,
    firePostback,
    appendHit = appendPostbackHitSafe,
    logEvent = (visitId, type, payload) =>
      callAnalytics('logEvent', visitId, type, payload),
    setVisitPhone = (id, phone) => callAnalytics('setVisitPhone', id, phone),
    resolveApprovalHold = defaultResolveApprovalHold,
  } = deps;

  /**
   * Always store the inbound billing callback.
   * Recover conversion when click_id / msisdn exists in our system.
   * Unknown click_id, or msisdn-only not in system → success: false (still logged).
   * Every query is written to the hit file, including skip / false / unmatched.
   */
  const persistHit = async (query, result = {}) => {
    const skipped = Boolean(result.skipped || result.vendorSkipped);
    const success = result.success === true && !skipped;
    const operatorStatus = parseOperatorStatus(query);
    let statusLabel = String(operatorStatus || 'OK').toUpperCase();
    if (skipped) statusLabel = 'SKIPPED';
    else if (result.success === false) statusLabel = 'FAILED';
    await appendHit({
      callType: ApiCallType.BILLING_CALLBACK,
      msisdn: parseCallbackMsisdn(query) || null,
      clickId: parseCallbackClickId(query) || null,
      requestUrl: '/api/flow/callback',
      requestBody: serializeBody({
        query,
        skipped,
        success: result.success === true,
        reason: result.reason || result.error || null,
        id: result.id || null,
        operatorStatus,
        vendorFired: result.vendorFired === true,
      }),
      responseStatus: 200,
      success,
      statusLabel,
      errorMessage: result.reason || result.error || null,
      query,
      reason: result.reason || result.error || '',
      createdAt: new Date(),
    });
  };

  const processOperatorCallbackInner = async (query = {}) => {
    const incomingMsisdn = parseCallbackMsisdn(query);
    const clickId = parseCallbackClickId(query);
    const status = parseOperatorStatus(query);
    const upperStatus = String(status || '').trim().toUpperCase();
    if (
      upperStatus === 'INACTIVE' ||
      upperStatus === 'PARKING' ||
      upperStatus === 'UNSUBSCRIBED'
    ) {
      return {
        success: true,
        skipped: true,
        reason: `Non-active callback status (${upperStatus}) — conversion held ("confirm pe")`,
      };
    }
    const chargeAmount = parseCallbackField(query, 'chargeAmount', 'charge_amount');
    const chargeStatus = parseCallbackField(query, 'chargeStatus', 'charge_status');

    const findLatestByMsisdn = async (msisdn) => {
      if (!msisdn) return null;
      return getPostbackRepo().findOne({
        where: { msisdn },
        order: { id: 'DESC' },
      });
    };

    const findVisitByClickId = async (cid) => {
      if (!cid) return null;
      return getVisitRepo()
        .createQueryBuilder('v')
        .where('v.click_id = :clickId', { clickId: cid })
        .orderBy('v.id', 'DESC')
        .getOne();
    };

    const findVisitByPhone = async (msisdn) => {
      if (!msisdn) return null;
      return getVisitRepo()
        .createQueryBuilder('v')
        .where('v.phone = :msisdn', { msisdn })
        .andWhere('(v.rcid IS NOT NULL OR v.click_id IS NOT NULL)')
        .orderBy('v.id', 'DESC')
        .getOne();
    };

    const logInbound = async (
      visitId,
      campaignId,
      rowClickId,
      rcid,
      msisdn,
      extra = {},
    ) => {
      const safeQuery = { ...query };
      if (safeQuery.msisdn) safeQuery.msisdn = maskPhone(safeQuery.msisdn);
      if (safeQuery.phone) safeQuery.phone = maskPhone(safeQuery.phone);
      const matched = extra.matched !== false;

      if (visitId) {
        const fired = extra.vendorFired === true;
        const held = extra.vendorFired === false;
        const skipInfo = `Vendor postback not sent because received status "${
          extra.receivedStatus || extra.operatorStatus || status
        }" is not in allowed statuses [${
          extra.allowedStatuses || 'active, success, ok, subscribed, 1, true'
        }].`;
        const info =
          extra.info ||
          (matched
            ? held
              ? skipInfo
              : fired
                ? 'Billing / operator callback received — firing vendor postback.'
                : 'Billing / operator callback received.'
            : 'Billing / operator callback received — not matched in our system.');
        const payload = {
          msisdn: maskPhone(msisdn),
          clickId: rowClickId || clickId || null,
          status,
          ...extra,
          info,
          reason: held ? info : extra.reason,
        };
        await logEvent(visitId, VisitEventType.CALLBACK_RECEIVED, payload);
      }
      const heldCall = extra.vendorFired === false;
      const skipInfo = `Vendor postback not sent because received status "${
        extra.receivedStatus || extra.operatorStatus || status
      }" is not in allowed statuses [${
        extra.allowedStatuses || 'active, success, ok, subscribed, 1, true'
      }].`;
      await logApiCall({
        visitId: visitId || null,
        campaignId: campaignId || null,
        msisdn: msisdn || null,
        rcid: rcid || null,
        clickId: rowClickId || clickId || null,
        callType: ApiCallType.BILLING_CALLBACK,
        requestUrl: '/api/flow/callback',
        requestBody: serializeBody({
          msisdn: maskPhone(msisdn),
          clickId: rowClickId || clickId || null,
          status,
          query: safeQuery,
          ...extra,
          info: heldCall
            ? extra.info || skipInfo
            : extra.info,
          reason: heldCall ? extra.info || skipInfo : extra.reason,
        }),
        responseStatus: 200,
        responseBody: null,
        success: matched,
        statusLabel: matched
          ? String(status || 'RECEIVED').toUpperCase().slice(0, 32)
          : 'UNMATCHED',
      });
    };

    const reject = async (reason) => {
      await logInbound(null, null, clickId || null, null, incomingMsisdn || null, {
        action: 'unmatched',
        reason,
        matched: false,
      });
      return { success: false, skipped: true, reason };
    };

    if (!incomingMsisdn && !clickId) {
      return reject('msisdn or click_id required');
    }

    const findTracking = async (campaignId, vendorId) => {
      try {
        if (campaignId && vendorId && deps.getTrackingRepo) {
          const repo = deps.getTrackingRepo();
          if (repo?.findOne) {
            return await repo.findOne({
              where: { campaignId: parseInt(campaignId, 10), vendorId: parseInt(vendorId, 10) },
            });
          }
        }
      } catch {
        // Safe fallback if repos not mocked/initialized in unit tests
      }
      return null;
    };

    const resolveAllowedStatuses = async (campaignId, vendorId) => {
      try {
        const tracking = await findTracking(campaignId, vendorId);
        if (tracking?.allowedCallbackStatuses?.trim()) {
          return tracking.allowedCallbackStatuses.trim();
        }
        if (vendorId && deps.getVendorRepo) {
          const repo = deps.getVendorRepo();
          if (repo?.findOne) {
            const vendor = await repo.findOne({ where: { id: parseInt(vendorId, 10) } });
            if (vendor?.allowedCallbackStatuses?.trim()) {
              return vendor.allowedCallbackStatuses.trim();
            }
          }
        }
        if (campaignId && deps.getCampaignRepo) {
          const repo = deps.getCampaignRepo();
          if (repo?.findOne) {
            const campaign = await repo.findOne({ where: { id: parseInt(campaignId, 10) } });
            if (campaign?.allowedCallbackStatuses?.trim()) {
              return campaign.allowedCallbackStatuses.trim();
            }
          }
        }
      } catch {
        // Safe fallback if repos not mocked/initialized in unit tests
      }
      return null;
    };

    const evaluatePayoutHold = async ({ campaignId, vendorId, decisionKey }) => {
      if (!campaignId || !vendorId) {
        return { held: false, payoutPercent: 100 };
      }
      const tracking = await findTracking(campaignId, vendorId);
      const payoutPercent = parsePayoutPercent(tracking?.payoutPercent);
      if (payoutPercent >= 100) {
        return { held: false, payoutPercent: 100 };
      }
      return resolveApprovalHold({
        campaignId,
        vendorId,
        payoutPercent,
        decisionKey,
      });
    };

    const buildPayoutHoldInfo = (payoutPercent) =>
      `Vendor postback held by payout percent (${payoutPercent}% — vendor cut ${100 - payoutPercent}%).`;

    const applyPayoutHold = async (row, payoutHold) => {
      const holdInfo = buildPayoutHoldInfo(payoutHold.payoutPercent);
      if (row && row.status !== ConversionPostbackStatus.SENT) {
        row.status = ConversionPostbackStatus.SKIPPED;
        row.errorMessage = `Payout hold — vendor cut ${100 - payoutHold.payoutPercent}%`;
        await getPostbackRepo().save(row);
      }
      if (logApiCall) {
        await logApiCall({
          visitId: row?.visitId || null,
          campaignId: row?.campaignId || null,
          msisdn: row?.msisdn || null,
          rcid: row?.rcid || null,
          clickId: row?.clickId || null,
          callType: ApiCallType.VENDOR_POSTBACK,
          requestUrl: row?.postbackUrl || '',
          requestBody: serializeBody({
            skipped: true,
            reason: 'payout_hold',
            payoutPercent: payoutHold.payoutPercent,
            postbackId: row?.id || null,
            vendorId: row?.vendorId || null,
          }),
          responseStatus: null,
          success: false,
          errorMessage: `payout hold (${payoutHold.payoutPercent}%)`,
          statusLabel: 'SKIPPED',
        });
      }
      return {
        success: true,
        id: row?.id,
        vendorFired: false,
        held: true,
        payoutPercent: payoutHold.payoutPercent,
        operatorStatus: status,
        status: row?.status || ConversionPostbackStatus.SKIPPED,
        reason: holdInfo,
      };
    };

    const firePending = async (pending, extra = {}) => {
      const allowedStatuses = await resolveAllowedStatuses(pending.campaignId, pending.vendorId);
      const decision = describeVendorFireDecision(status, allowedStatuses);
      const fireVendor = decision.shouldFire;
      pending.operatorStatus = status;
      if (chargeAmount !== null) pending.chargeAmount = chargeAmount;
      if (chargeStatus !== null) pending.chargeStatus = chargeStatus;
      const alreadySent = pending.status === ConversionPostbackStatus.SENT;
      const alreadyPayoutHeld =
        pending.status === ConversionPostbackStatus.SKIPPED &&
        /payout hold/i.test(String(pending.errorMessage || ''));
      if (
        fireVendor &&
        !alreadySent &&
        !alreadyPayoutHeld &&
        pending.status !== ConversionPostbackStatus.RECEIVED
      ) {
        pending.status = ConversionPostbackStatus.RECEIVED;
      }
      await getPostbackRepo().save(pending);
      const fireMeta = {
        operatorStatus: status,
        receivedStatus: decision.received,
        allowedStatuses: decision.allowedLabel,
        info: decision.info,
        vendorFired: fireVendor,
        postbackId: pending.id,
        vendorId: pending.vendorId,
        campid: pending.campid,
        trackingCampid: pending.trackingCampid,
      };
      if (!fireVendor) {
        await logInbound(
          pending.visitId,
          pending.campaignId,
          pending.clickId,
          pending.rcid,
          pending.msisdn,
          {
            ...extra,
            ...fireMeta,
            action: 'hold',
            reason: decision.info,
          },
        );
        return {
          success: true,
          id: pending.id,
          vendorFired: false,
          operatorStatus: status,
          status: pending.status,
          reason: decision.info,
        };
      }
      if (alreadyPayoutHeld) {
        const holdInfo = pending.errorMessage || 'Vendor postback already held by payout percent.';
        await logInbound(
          pending.visitId,
          pending.campaignId,
          pending.clickId,
          pending.rcid,
          pending.msisdn,
          {
            ...extra,
            ...fireMeta,
            vendorFired: false,
            action: 'payout_hold',
            info: holdInfo,
            reason: holdInfo,
          },
        );
        return {
          success: true,
          id: pending.id,
          vendorFired: false,
          held: true,
          operatorStatus: status,
          status: pending.status,
          reason: holdInfo,
        };
      }
      if (!alreadySent) {
        const decisionKey =
          pending.clickId ||
          (pending.visitId ? String(pending.visitId) : '') ||
          (pending.msisdn ? String(pending.msisdn) : '') ||
          (pending.id ? String(pending.id) : '');
        const payoutHold = await evaluatePayoutHold({
          campaignId: pending.campaignId,
          vendorId: pending.vendorId,
          decisionKey,
        });
        if (payoutHold.held) {
          const holdInfo = buildPayoutHoldInfo(payoutHold.payoutPercent);
          await logInbound(
            pending.visitId,
            pending.campaignId,
            pending.clickId,
            pending.rcid,
            pending.msisdn,
            {
              ...extra,
              ...fireMeta,
              vendorFired: false,
              action: 'payout_hold',
              payoutPercent: payoutHold.payoutPercent,
              info: holdInfo,
              reason: holdInfo,
            },
          );
          return applyPayoutHold(pending, payoutHold);
        }
      }
      await logInbound(
        pending.visitId,
        pending.campaignId,
        pending.clickId,
        pending.rcid,
        pending.msisdn,
        {
          ...extra,
          ...fireMeta,
          action: 'fire',
        },
      );
      const fired = await firePostback(pending.id);
      return { ...fired, vendorFired: true, operatorStatus: status };
    };

    const registerAndFireFromVisit = async (visit, msisdn, extra = {}) => {
      const allowedStatuses = await resolveAllowedStatuses(visit.campaignId, visit.vendorId);
      const decision = describeVendorFireDecision(status, allowedStatuses);
      const fireVendor = decision.shouldFire;
      const digits = String(msisdn || '').replace(/\D/g, '') || '';
      const visitPhone = String(visit.phone || '').replace(/\D/g, '');
      if (visit.id && digits && !visitPhone) {
        await setVisitPhone(visit.id, digits).catch(() => {});
      }

      const payoutHold = fireVendor
        ? await evaluatePayoutHold({
            campaignId: visit.campaignId,
            vendorId: visit.vendorId,
            decisionKey:
              visit.clickId ||
              clickId ||
              (visit.id ? String(visit.id) : '') ||
              digits ||
              visitPhone,
          })
        : { held: false, payoutPercent: 100 };

      const willFireVendor = fireVendor && !payoutHold.held;
      const holdInfo = payoutHold.held ? buildPayoutHoldInfo(payoutHold.payoutPercent) : null;

      await logInbound(
        visit.id,
        visit.campaignId,
        visit.clickId || clickId,
        visit.rcid,
        digits || visitPhone || null,
        {
          ...extra,
          matchPath: extra.reason || null,
          vendorFired: willFireVendor,
          operatorStatus: status,
          receivedStatus: decision.received,
          allowedStatuses: decision.allowedLabel,
          info: payoutHold.held ? holdInfo : decision.info,
          vendorId: visit.vendorId,
          payoutPercent: payoutHold.held ? payoutHold.payoutPercent : undefined,
          action: payoutHold.held ? 'payout_hold' : extra.action,
          reason: willFireVendor ? extra.reason : payoutHold.held ? holdInfo : decision.info,
        },
      );

      const registered = await registerPending({
        visitId: visit.id,
        msisdn: digits || null,
        campaignId: visit.campaignId,
        vendorId: visit.vendorId,
        affiliateId: null,
        clickId: visit.clickId || clickId || null,
        rcid: visit.rcid,
        campid: visit.campid || '',
        trackingCampid: visit.trackingCampid || '',
        keepIfSent: true,
        asReceived: willFireVendor,
        operatorStatus: status,
        chargeAmount,
        chargeStatus,
      });
      if (registered.skipped && !registered.id) {
        return { success: false, ...registered, operatorStatus: status };
      }
      const id = registered.id;
      if (!id) {
        return { success: false, skipped: true, reason: 'No pending callback', operatorStatus: status };
      }
      if (!fireVendor) {
        return {
          success: true,
          id,
          vendorFired: false,
          operatorStatus: status,
          status: registered.status,
          reason: decision.info,
        };
      }
      if (payoutHold.held) {
        const row = await getPostbackRepo().findOne({ where: { id } });
        return applyPayoutHold(row || { id, visitId: visit.id, campaignId: visit.campaignId, vendorId: visit.vendorId, msisdn: digits || null, clickId: visit.clickId || clickId || null, rcid: visit.rcid }, payoutHold);
      }
      const fired = await firePostback(id);
      return { ...fired, vendorFired: true, operatorStatus: status };
    };

    // click_id present: recover if that click exists here (MSISDN optional).
    if (clickId) {
      const visit = await findVisitByClickId(clickId);
      if (visit) {
        const phone =
          incomingMsisdn || String(visit.phone || '').replace(/\D/g, '') || '';
        return registerAndFireFromVisit(visit, phone, {
          action: 'register_then_fire',
          reason: incomingMsisdn
            ? 'click_id + msisdn — visit by click_id'
            : phone
              ? 'click_id only — msisdn from visit'
              : 'click_id only — stored without msisdn',
          campid: visit.campid,
          trackingCampid: visit.trackingCampid,
        });
      }
      if (!incomingMsisdn) {
        return reject('No visit for click_id');
      }
    }

    // msisdn present (alone, or unknown click_id): recover if number is in system.
    if (incomingMsisdn) {
      const pending = await findLatestByMsisdn(incomingMsisdn);
      if (pending) {
        return firePending(pending);
      }

      const visitByPhone = await findVisitByPhone(incomingMsisdn);
      if (visitByPhone) {
        return registerAndFireFromVisit(visitByPhone, incomingMsisdn, {
          action: 'register_then_fire',
          reason: 'no pending row — registered from latest visit',
          campid: visitByPhone.campid,
          trackingCampid: visitByPhone.trackingCampid,
        });
      }

      return reject(
        clickId ? 'No visit for click_id and msisdn not in system' : 'msisdn not in system',
      );
    }

    return reject('No pending callback');
  };

  const processOperatorCallback = async (query = {}) => {
    let result = { success: false, skipped: true, reason: 'unprocessed' };
    try {
      result = await processOperatorCallbackInner(query);
      return result;
    } catch (err) {
      result = {
        success: false,
        skipped: true,
        reason: err?.message || 'callback error',
      };
      throw err;
    } finally {
      try {
        await persistHit(query, result);
      } catch (err) {
        console.warn(`callback hit file write failed: ${err?.message || err}`);
      }
    }
  };

  return { processOperatorCallback };
};
