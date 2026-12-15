import { getRepo } from '../../infra/database.js';
import { Country, Operator, Campaign } from '../../database/entities/index.js';
import { formatTrackingId } from '../../common/utils/tracking.util.js';

function normalizeCode(val) {
  return String(val || '').trim().toUpperCase();
}

export async function listMarkets(userId) {
  const operators = await getRepo(Operator).find({
    where: { userId },
    relations: ['country'],
    order: { createdAt: 'DESC' },
  });

  const campaigns = await getRepo(Campaign).find({
    where: { userId },
    select: ['id', 'operatorId', 'active'],
  });

  const countsByOperator = new Map();
  for (const c of campaigns) {
    if (!c.operatorId) continue;
    const prev = countsByOperator.get(c.operatorId) || { total: 0, active: 0 };
    prev.total += 1;
    if (c.active) prev.active += 1;
    countsByOperator.set(c.operatorId, prev);
  }

  return operators.map((op) => {
    const stats = countsByOperator.get(op.id) || { total: 0, active: 0 };
    return {
      id: op.id,
      countryId: op.countryId,
      countryName: op.country?.name || '',
      countryCode: op.country?.code || '',
      operatorName: op.name,
      operatorCode: op.code,
      zeroConvAlertEnabled: Boolean(op.zeroConvAlertEnabled),
      campaignCount: stats.total,
      activeCampaignCount: stats.active,
      createdAt: op.createdAt,
    };
  });
}

export async function createMarket(userId, payload) {
  const countryName = String(payload.countryName || '').trim();
  const countryCode = normalizeCode(payload.countryCode);
  const operatorName = String(payload.operatorName || '').trim();
  const operatorCode = normalizeCode(payload.operatorCode);

  if (!countryName || !countryCode || !operatorName || !operatorCode) {
    const err = new Error('countryName, countryCode, operatorName, and operatorCode are required');
    err.statusCode = 400;
    throw err;
  }

  const countryRepo = getRepo(Country);
  let country = await countryRepo.findOne({ where: { userId, code: countryCode } });
  if (!country) {
    country = await countryRepo.save(
      countryRepo.create({ userId, name: countryName, code: countryCode }),
    );
  }

  const operatorRepo = getRepo(Operator);
  const existingOp = await operatorRepo.findOne({
    where: { countryId: country.id, code: operatorCode },
  });
  if (existingOp) {
    const err = new Error(`Operator ${operatorCode} already exists in ${countryCode}`);
    err.statusCode = 409;
    throw err;
  }

  const operator = await operatorRepo.save(
    operatorRepo.create({
      userId,
      countryId: country.id,
      name: operatorName,
      code: operatorCode,
      zeroConvAlertEnabled: Boolean(payload.zeroConvAlertEnabled),
    }),
  );

  return {
    id: operator.id,
    countryId: country.id,
    countryName: country.name,
    countryCode: country.code,
    operatorName: operator.name,
    operatorCode: operator.code,
    zeroConvAlertEnabled: operator.zeroConvAlertEnabled,
    campaignCount: 0,
    activeCampaignCount: 0,
  };
}

export async function findMarketByCodes(userId, countryCode, operatorCode) {
  const cc = normalizeCode(countryCode);
  const oc = normalizeCode(operatorCode);
  const operator = await getRepo(Operator)
    .createQueryBuilder('op')
    .innerJoinAndSelect('op.country', 'c')
    .where('op.user_id = :userId', { userId })
    .andWhere('UPPER(c.code) = :cc', { cc })
    .andWhere('UPPER(op.code) = :oc', { oc })
    .getOne();

  if (!operator) {
    const err = new Error(`Market ${cc}/${oc} not found`);
    err.statusCode = 404;
    throw err;
  }
  return operator;
}

export async function updateMarket(userId, countryCode, operatorCode, payload) {
  const operator = await findMarketByCodes(userId, countryCode, operatorCode);
  const countryRepo = getRepo(Country);
  const operatorRepo = getRepo(Operator);
  const campaignRepo = getRepo(Campaign);

  const country = operator.country;
  if (payload.countryName?.trim()) country.name = payload.countryName.trim();
  if (payload.countryCode?.trim()) country.code = normalizeCode(payload.countryCode);
  await countryRepo.save(country);

  if (payload.operatorName?.trim()) operator.name = payload.operatorName.trim();
  if (payload.operatorCode?.trim()) operator.code = normalizeCode(payload.operatorCode);
  await operatorRepo.save(operator);

  // Keep denormalized campaign labels in sync
  await campaignRepo
    .createQueryBuilder()
    .update(Campaign)
    .set({ country: country.name, operator: operator.name })
    .where('operator_id = :operatorId', { operatorId: operator.id })
    .execute();

  return {
    id: operator.id,
    countryId: country.id,
    countryName: country.name,
    countryCode: country.code,
    operatorName: operator.name,
    operatorCode: operator.code,
    zeroConvAlertEnabled: operator.zeroConvAlertEnabled,
  };
}

export async function toggleZeroConvAlert(userId, countryCode, operatorCode, enabled) {
  const operator = await findMarketByCodes(userId, countryCode, operatorCode);
  operator.zeroConvAlertEnabled =
    typeof enabled === 'boolean' ? enabled : !operator.zeroConvAlertEnabled;
  await getRepo(Operator).save(operator);
  return {
    operatorId: operator.id,
    zeroConvAlertEnabled: operator.zeroConvAlertEnabled,
  };
}

export async function listMarketCampaigns(userId, countryCode, operatorCode) {
  const operator = await findMarketByCodes(userId, countryCode, operatorCode);
  const campaigns = await getRepo(Campaign).find({
    where: { userId, operatorId: operator.id },
    order: { createdAt: 'DESC' },
  });

  return campaigns.map((c) => ({
    ...c,
    countryCode: operator.country.code,
    operatorCode: operator.code,
    trackingId: formatTrackingId(operator.country.code, operator.code, c.id),
  }));
}
