import axios from 'axios';
import { getRepo } from '../../infra/database.js';
import {
  ConversionPostback,
  Vendor,
  VisitEvent,
  VisitEventType,
} from '../../database/entities/index.js';
import { substituteMacros } from '../../common/utils/tracking.util.js';

export async function registerPendingPostback({
  visitId,
  campaignId,
  vendorId,
  msisdn,
  campid,
  trackingCampid,
  clickId,
  rcid,
  status = 'pending',
}) {
  if (!campaignId) return null;
  const repo = getRepo(ConversionPostback);

  let vendor = null;
  if (vendorId) {
    vendor = await getRepo(Vendor).findOne({ where: { id: Number(vendorId) } });
  }

  const rawUrl = vendor?.postbackUrl || null;
  const resolvedUrl = rawUrl
    ? substituteMacros(rawUrl, {
        msisdn: msisdn || '',
        click_id: clickId || '',
        rcid: rcid || '',
        campid: campid || '',
        tracking_campid: trackingCampid || '',
        visit_id: visitId || '',
        vendor: vendor?.code || '',
      })
    : null;

  const cleanMsisdn = msisdn ? String(msisdn).replace(/\D/g, '') : null;

  let existing = null;
  if (cleanMsisdn) {
    existing = await repo.findOne({ where: { msisdn: cleanMsisdn } });
  }

  const row = existing || repo.create({});
  row.visitId = visitId || row.visitId || null;
  row.campaignId = Number(campaignId);
  row.vendorId = vendorId ? Number(vendorId) : row.vendorId || null;
  row.msisdn = cleanMsisdn || row.msisdn || null;
  row.campid = campid || row.campid || '';
  row.trackingCampid = trackingCampid || row.trackingCampid || '';
  row.clickId = clickId || row.clickId || '';
  row.rcid = rcid || row.rcid || '';
  row.postbackUrl = resolvedUrl || row.postbackUrl || null;
  if (!existing) row.status = status;

  const saved = await repo.save(row);

  if (visitId) {
    await getRepo(VisitEvent).save(
      getRepo(VisitEvent).create({
        visitId,
        eventType: VisitEventType.POSTBACK_PENDING,
        metadata: { postbackId: saved.id, status: saved.status },
      }),
    );
  }

  return saved;
}

export async function fireVendorPostback(postbackId, { force = false } = {}) {
  const repo = getRepo(ConversionPostback);
  const pb = await repo.findOne({ where: { id: Number(postbackId) } });
  if (!pb) {
    const err = new Error('Postback not found');
    err.statusCode = 404;
    throw err;
  }

  if (!pb.postbackUrl) {
    pb.status = 'skipped';
    pb.errorMessage = 'No vendor postbackUrl configured';
    return repo.save(pb);
  }

  if (pb.status === 'sent' && !force) {
    return pb;
  }

  try {
    const res = await axios.get(pb.postbackUrl, { timeout: 10000 });
    pb.status = 'sent';
    pb.httpStatus = res.status;
    pb.responseBody =
      typeof res.data === 'string' ? res.data.slice(0, 1000) : JSON.stringify(res.data).slice(0, 1000);
    pb.errorMessage = null;
    pb.sentAt = new Date();
    await repo.save(pb);

    if (pb.visitId) {
      await getRepo(VisitEvent).save(
        getRepo(VisitEvent).create({
          visitId: pb.visitId,
          eventType: VisitEventType.POSTBACK_SENT,
          metadata: { postbackId: pb.id, httpStatus: res.status },
        }),
      );
    }
  } catch (err) {
    pb.status = 'failed';
    pb.httpStatus = err.response?.status || null;
    pb.errorMessage = err.message;
    await repo.save(pb);

    if (pb.visitId) {
      await getRepo(VisitEvent).save(
        getRepo(VisitEvent).create({
          visitId: pb.visitId,
          eventType: VisitEventType.POSTBACK_FAILED,
          metadata: { postbackId: pb.id, error: err.message },
        }),
      );
    }
  }
  return pb;
}

export async function listPostbacks({ limit = 50 } = {}) {
  return getRepo(ConversionPostback).find({
    order: { createdAt: 'DESC' },
    take: Math.min(200, Number(limit) || 50),
  });
}
