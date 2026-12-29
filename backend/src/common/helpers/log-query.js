export const applyCreatedAtRange = (qb, alias, from, to) => {
  if (from) qb.andWhere(`${alias}.createdAt >= :from`, { from });
  if (to) qb.andWhere(`${alias}.createdAt <= :to`, { to });
  return qb;
};

export const applyCampaignScope = (qb, alias, campaignIds = []) => {
  if (!campaignIds.length) {
    qb.andWhere('1 = 0');
    return qb;
  }
  qb.andWhere(`${alias}.campaignId IN (:...campaignIds)`, { campaignIds });
  return qb;
};
