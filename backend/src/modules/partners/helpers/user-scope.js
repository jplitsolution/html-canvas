export const resolveUserScope = async ({
  userId,
  getCampaignRepo,
  getVendorRepo,
}) => {
  const [campaigns, vendors] = await Promise.all([
    getCampaignRepo().find({
      where: { userId },
      relations: { marketOperator: { country: true } },
    }),
    getVendorRepo().find({
      where: { userId },
      select: ['id', 'name', 'code'],
    }),
  ]);
  return {
    campaignIds: campaigns.map((c) => c.id),
    vendorIds: vendors.map((v) => v.id),
    campaigns,
    vendors,
  };
};
