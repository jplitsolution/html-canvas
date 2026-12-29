import { getRepository } from '../../database/index.js';
import { ApiCallLog } from '../../database/entities/api-call-log.entity.js';
import { searchService } from '../search/search.service.js';

const MAX_BODY = 8000;

const truncate = (value) => {
  if (value == null) return null;
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  return str.length > MAX_BODY ? str.slice(0, MAX_BODY) : str;
};

// Admin session/log views intentionally keep the full MSISDN for the owning user.
const maskPhone = (phone) => {
  if (!phone) return undefined;
  return String(phone).trim();
};

export const createApiCallLogService = () => {
  const getRepo = () => getRepository(ApiCallLog);

  const record = async (input) => {
    let resolvedVendorId = input.vendorId ? parseInt(input.vendorId, 10) : null;
    let clickId = input.clickId || null;
    let rcid = input.rcid || null;
    let campaignId = input.campaignId ? parseInt(input.campaignId, 10) : null;

    if (input.visitId && (!resolvedVendorId || !clickId || !rcid || !campaignId)) {
      try {
        const { Visit } = await import('../../database/entities/visit.entity.js');
        const visit = await getRepository(Visit).findOne({
          where: { id: parseInt(input.visitId, 10) },
        });
        if (visit) {
          if (!resolvedVendorId && visit.vendorId) {
            resolvedVendorId = visit.vendorId;
          }
          if (!clickId && visit.clickId) {
            clickId = visit.clickId;
          }
          if (!rcid && visit.rcid) {
            rcid = visit.rcid;
          }
          if (!campaignId && visit.campaignId) {
            campaignId = visit.campaignId;
          }
        }
      } catch {
        // swallow lookup errors
      }
    }

    const row = getRepo().create({
      visitId: input.visitId ? parseInt(input.visitId, 10) : null,
      campaignId,
      msisdn: input.msisdn ? String(input.msisdn).replace(/\D/g, '') : null,
      rcid,
      clickId,
      callType: input.callType,
      requestUrl: truncate(input.requestUrl),
      requestBody: truncate(input.requestBody),
      responseStatus: input.responseStatus ?? null,
      responseBody: truncate(input.responseBody),
      success: input.success ?? null,
      errorMessage: input.errorMessage
        ? String(input.errorMessage).slice(0, 2000)
        : null,
    });
    const saved = await getRepo().save(row);

    const statusLabel =
      input.statusLabel || (saved.success ? 'SUCCESS' : 'FAILED');

    // ES is the scalable log layer; DB remains source of truth.
    void searchService.indexEvent({
      campaignId: saved.campaignId,
      visitId: saved.visitId,
      vendorId: resolvedVendorId,
      clickId: saved.clickId,
      rcid: saved.rcid,
      phoneMasked: maskPhone(saved.msisdn),
      phone: saved.msisdn || null,
      eventType: `API_${String(saved.callType || '').toUpperCase()}`,
      status: statusLabel,
      requestUrl: saved.requestUrl,
      requestBody: saved.requestBody,
      responseBody: saved.responseBody,
      responseStatus: saved.responseStatus,
      errorMessage: saved.errorMessage,
      success: saved.success,
      timestamp: new Date().toISOString(),
    });

    return saved;
  };

  /**
   * One successful checksub per visit + MSISDN (HE or OTP already ran it).
   */
  const findLatestSuccessfulChecksub = async (visitId, msisdn) => {
    const vid = visitId ? parseInt(visitId, 10) : NaN;
    const digits = msisdn ? String(msisdn).replace(/\D/g, '') : '';
    if (!Number.isFinite(vid) || !digits) return null;
    return getRepo().findOne({
      where: {
        visitId: vid,
        callType: 'checksub',
        msisdn: digits,
        success: true,
      },
      order: { id: 'DESC' },
    });
  };

  return { record, findLatestSuccessfulChecksub };
};

export const apiCallLogService = createApiCallLogService();
