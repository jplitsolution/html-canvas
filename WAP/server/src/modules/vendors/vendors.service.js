import { getRepo } from '../../infra/database.js';
import { Campaign, CampaignTracking, Vendor } from '../../database/entities/index.js';

export async function listVendors(userId) {
  return getRepo(Vendor).find({
    where: { userId },
    order: { createdAt: 'DESC' },
  });
}

export async function createVendor(userId, payload) {
  const name = String(payload.name || '').trim();
  const code = String(payload.code || '').trim().toLowerCase();
  if (!name || !code) {
    const err = new Error('Vendor name and code are required');
    err.statusCode = 400;
    throw err;
  }

  const repo = getRepo(Vendor);
  const existing = await repo.findOne({ where: { userId, code } });
  if (existing) {
    const err = new Error(`Vendor code "${code}" already exists`);
    err.statusCode = 409;
    throw err;
  }

  return repo.save(
    repo.create({
      userId,
      name,
      code,
      active: payload.active !== undefined ? Boolean(payload.active) : true,
      postbackUrl: payload.postbackUrl?.trim() || null,
      allowedCallbackStatuses: payload.allowedCallbackStatuses || null,
    }),
  );
}

export async function updateVendor(userId, id, payload) {
  const repo = getRepo(Vendor);
  const vendor = await repo.findOne({ where: { id: Number(id), userId } });
  if (!vendor) {
    const err = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }
  if (payload.name !== undefined) vendor.name = String(payload.name).trim();
  if (payload.code !== undefined) vendor.code = String(payload.code).trim().toLowerCase();
  if (payload.active !== undefined) vendor.active = Boolean(payload.active);
  if (payload.postbackUrl !== undefined) vendor.postbackUrl = payload.postbackUrl?.trim() || null;
  if (payload.allowedCallbackStatuses !== undefined) {
    vendor.allowedCallbackStatuses = payload.allowedCallbackStatuses;
  }
  return repo.save(vendor);
}

export async function deleteVendor(userId, id) {
  const repo = getRepo(Vendor);
  const vendor = await repo.findOne({ where: { id: Number(id), userId } });
  if (!vendor) {
    const err = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }
  await repo.delete(vendor.id);
  return { deleted: true, id: vendor.id };
}

export async function listCampaignVendors(userId, campaignId) {
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  return getRepo(CampaignTracking).find({
    where: { campaignId: campaign.id },
    relations: ['vendor'],
    order: { id: 'ASC' },
  });
}

export async function assignVendorToCampaign(userId, campaignId, payload) {
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  const vendorId = Number(payload.vendorId);
  const vendor = await getRepo(Vendor).findOne({ where: { id: vendorId, userId } });
  if (!vendor) {
    const err = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }

  const repo = getRepo(CampaignTracking);
  let tracking = await repo.findOne({ where: { campaignId: campaign.id, vendorId } });
  const payout = Math.min(100, Math.max(0, Number(payload.payoutPercent ?? 100)));

  if (tracking) {
    tracking.payoutPercent = payout;
    tracking.active = payload.active !== undefined ? Boolean(payload.active) : tracking.active;
    if (payload.allowedCallbackStatuses !== undefined) {
      tracking.allowedCallbackStatuses = payload.allowedCallbackStatuses;
    }
  } else {
    tracking = repo.create({
      campaignId: campaign.id,
      vendorId,
      payoutPercent: payout,
      active: payload.active !== undefined ? Boolean(payload.active) : true,
      allowedCallbackStatuses:
        payload.allowedCallbackStatuses ?? vendor.allowedCallbackStatuses ?? null,
    });
  }

  const saved = await repo.save(tracking);
  return { ...saved, vendor };
}

export async function removeVendorFromCampaign(userId, campaignId, vendorId) {
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  await getRepo(CampaignTracking).delete({
    campaignId: campaign.id,
    vendorId: Number(vendorId),
  });
  return { removed: true };
}
