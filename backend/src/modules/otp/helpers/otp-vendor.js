export const resolveAssignedVendor = async ({
  campaign,
  vendorRaw,
  getVendorRepo,
  getTrackingRepo,
  missingVendorError,
}) => {
  const ref = String(vendorRaw || '').trim();
  if (!ref) throw missingVendorError(campaign.id);

  let vendor = null;
  if (/^\d+$/.test(ref)) {
    vendor = await getVendorRepo().findOne({ where: { id: Number(ref) } });
  }
  if (!vendor) {
    vendor = await getVendorRepo().findOne({
      where: { code: ref, userId: campaign.userId },
    });
  }
  if (!vendor) {
    const err = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }
  if (vendor.active === false) {
    const err = new Error('Vendor is deactivated');
    err.statusCode = 400;
    throw err;
  }

  const tracking = await getTrackingRepo().findOne({
    where: { campaignId: campaign.id, vendorId: vendor.id },
  });
  if (!tracking || tracking.active === false) {
    const err = new Error('This vendor is not assigned to the campaign');
    err.statusCode = 400;
    throw err;
  }

  return { vendor, tracking };
};
