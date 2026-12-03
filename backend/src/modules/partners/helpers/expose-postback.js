import { getRepository } from '../../../database/index.js';
import { Visit } from '../../../database/entities/visit.entity.js';
import {
  ConversionPostback,
  ConversionPostbackStatus,
} from '../../../database/entities/conversion-postback.entity.js';
import { ApiCallType } from '../../../database/entities/api-call-log.entity.js';
import { apiCallLogService } from '../../flow/api-call-log.service.js';
import { postbackService } from '../postback.service.js';

/**
 * Queue and (unless held) immediately fire the vendor CPA postback after an
 * API-expose PIN/OTP verification succeeds.
 */
export async function queueExposeConversionPostback({
  visitId,
  visit: visitInput = null,
  msisdn,
  campaignId,
  trackingId = '',
  vendorId = null,
  held = false,
  payoutPercent = 100,
  seq = null,
  keepIfSent = true,
}) {
  try {
    const parsedVisitId = visitId ? parseInt(visitId, 10) : visitInput?.id || null;
    const visit =
      visitInput ||
      (parsedVisitId
        ? await getRepository(Visit).findOne({ where: { id: parsedVisitId } })
        : null);

    const resolvedVendorId = vendorId || visit?.vendorId || null;
    const queued = await postbackService.registerPending({
      visitId: parsedVisitId,
      msisdn: msisdn || visit?.phone || '',
      campaignId: campaignId || visit?.campaignId || null,
      vendorId: resolvedVendorId,
      clickId: visit?.clickId || '',
      rcid: visit?.rcid || visit?.clickId || '',
      campid: visit?.campid || '',
      trackingCampid: visit?.trackingCampid || trackingId || '',
      keepIfSent,
      fireImmediate: !held,
    });

    if (held && queued?.id) {
      const repo = getRepository(ConversionPostback);
      const row = await repo.findOne({ where: { id: queued.id } });
      if (row && row.status !== ConversionPostbackStatus.SENT) {
        row.status = ConversionPostbackStatus.SKIPPED;
        row.errorMessage = `Payout hold — vendor cut ${100 - payoutPercent}% (seq ${seq ?? '-'})`;
        await repo.save(row);
      }
      await apiCallLogService.record({
        visitId: parsedVisitId,
        campaignId: campaignId || visit?.campaignId || null,
        msisdn: msisdn || visit?.phone || null,
        rcid: row?.rcid || visit?.rcid || null,
        clickId: row?.clickId || visit?.clickId || null,
        vendorId: resolvedVendorId,
        callType: ApiCallType.VENDOR_POSTBACK,
        requestUrl: row?.postbackUrl || '',
        requestBody: JSON.stringify({
          skipped: true,
          reason: 'payout_hold',
          payoutPercent,
          seq,
          postbackId: queued.id,
          vendorId: resolvedVendorId,
        }),
        success: false,
        errorMessage: `payout hold (${payoutPercent}%)`,
        statusLabel: 'SKIPPED',
      });
    }
    return queued;
  } catch (err) {
    console.warn(`[expose-postback] Failed to queue postback: ${err?.message || err}`);
    return null;
  }
}
