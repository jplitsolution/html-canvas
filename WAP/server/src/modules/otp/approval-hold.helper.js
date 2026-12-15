import crypto from 'crypto';

export const APPROVAL_TOLERANCE_PERCENT = Number(process.env.APPROVAL_TOLERANCE_PERCENT || 2);
export const APPROVAL_CONTROL_TTL_SECONDS = 8 * 24 * 60 * 60;

export const APPROVAL_CONTROL_LUA = `
local totalKey = KEYS[1]
local approvedKey = KEYS[2]
local percentageKey = KEYS[3]
local percentageArg = ARGV[1]
local toleranceArg = ARGV[2]
local bucketArg = ARGV[3]
local ttlArg = ARGV[4]

local percentage = tonumber(percentageArg)
local tolerance = tonumber(toleranceArg)
local bucket = tonumber(bucketArg)
local ttl = tonumber(ttlArg)

if percentage < 0 then percentage = 0 end
if percentage > 100 then percentage = 100 end
if tolerance < 0 then tolerance = 0 end

local storedPercentage = redis.call('GET', percentageKey)
if (not storedPercentage) or storedPercentage ~= percentageArg then
  redis.call('DEL', totalKey)
  redis.call('DEL', approvedKey)
  redis.call('SET', percentageKey, percentageArg, 'EX', ttl)
end

local total = redis.call('INCR', totalKey)
redis.call('EXPIRE', totalKey, ttl)
redis.call('EXPIRE', approvedKey, ttl)
redis.call('EXPIRE', percentageKey, ttl)

local approved = tonumber(redis.call('GET', approvedKey) or '0')
local targetApproved = math.floor((percentage * total) / 100)
local maxPercent = percentage + tolerance
if maxPercent > 100 then maxPercent = 100 end
local maxAllowed = math.ceil((maxPercent * total) / 100)

local status = 'pending'
if percentage >= 100 then
  if approved < maxAllowed then
    approved = redis.call('INCR', approvedKey)
    status = 'approved'
  end
elseif percentage > 0 then
  if approved < targetApproved then
    approved = redis.call('INCR', approvedKey)
    status = 'approved'
  elseif approved < maxAllowed and bucket < math.floor((percentage * 100) + 0.5) then
    approved = redis.call('INCR', approvedKey)
    status = 'approved'
  end
end
redis.call('EXPIRE', approvedKey, ttl)
return { status, tostring(total), tostring(approved) }
`;

export const HELD_OTP_MESSAGE = 'OTP verification could not be completed. Please try again.';

export async function resolveApprovalHold(redisClient, { campaignId, vendorId, payoutPercent }) {
  const pct = Math.min(100, Math.max(0, Number(payoutPercent ?? 100)));
  if (pct >= 100) return { held: false, status: 'approved', payoutPercent: 100 };
  if (pct <= 0) return { held: true, status: 'pending', payoutPercent: 0 };

  if (!redisClient || redisClient.status !== 'ready') {
    const held = Math.random() * 100 >= pct;
    return { held, status: held ? 'pending' : 'approved', payoutPercent: pct };
  }

  const day = new Date().toISOString().slice(0, 10);
  const entity = `c${campaignId}:v${Number(vendorId) || 0}:${day}`;
  const bucket = crypto.randomInt(0, 10000);
  const res = await redisClient.eval(
    APPROVAL_CONTROL_LUA,
    3,
    `approval:total:${entity}`,
    `approval:approved:${entity}`,
    `approval:pct:${entity}`,
    String(pct),
    String(APPROVAL_TOLERANCE_PERCENT),
    String(bucket),
    String(APPROVAL_CONTROL_TTL_SECONDS),
  );
  const status = String(res?.[0] || 'approved');
  return { held: status !== 'approved', status, payoutPercent: pct };
}
