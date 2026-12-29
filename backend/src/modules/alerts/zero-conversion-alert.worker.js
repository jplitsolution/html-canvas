import { Queue, Worker } from 'bullmq';
import getConfig from '../../config/configuration.js';
import { redisService } from '../../common/services/redis.service.js';
import { alertsService } from './alerts.service.js';

const CHECK_QUEUE_NAME = 'zero-conv-check';
const NOTIFY_QUEUE_NAME = 'zero-conv-notify';
const LOG_PREFIX = '[ZeroConvAlerts]';

let checkQueue = null;
let notifyQueue = null;
let checkWorker = null;
let notifyWorker = null;

const getBullConnection = () => {
  const redis = getConfig().redis || {};
  return {
    host: redis.host || '127.0.0.1',
    port: redis.port || 6379,
    password: redis.password || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
};

const buildZeroConvPayload = (market) => {
  const code = `${market.countryCode}-${market.operatorCode}`;
  const label = `${market.countryName} - ${market.operatorName} (${code})`;
  const subject = `[WAP Manager] Zero-Conversion Alert: ${label}`;
  const telegramHtml = [
    `⚠️ <b>Zero-Conversion Alert</b>`,
    `<b>Market:</b> ${label}`,
    `<b>Past 1 Hour:</b> ${market.visitsCount} visits, <b>0 conversions</b>`,
  ].join('\n');
  const emailText = `Zero-Conversion Alert\nMarket: ${label}\nPast 1 Hour: ${market.visitsCount} visits, 0 conversions.`;
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5;">
      <h3 style="margin: 0 0 8px; color: #b45309;">⚠️ Zero-Conversion Alert</h3>
      <p style="margin: 4px 0;"><strong>Market:</strong> ${label}</p>
      <p style="margin: 4px 0;"><strong>Past 1 Hour:</strong> ${market.visitsCount} visits, <strong>0 conversions</strong></p>
    </div>
  `;
  return { subject, telegramHtml, emailText, emailHtml };
};

const processCheckJob = async () => {
  const zeroMarkets = await alertsService.findZeroConversionMarkets();
  if (!zeroMarkets.length) return { checked: 0, queued: 0 };

  let queued = 0;
  for (const market of zeroMarkets) {
    const cooldownKey = `alert:zero_conv:cooldown:${market.operatorId}`;
    const inCooldown = await redisService.get(cooldownKey);
    if (inCooldown) continue;

    const cfg = await alertsService.getEffectiveAlertConfig(market.userId);
    const payload = buildZeroConvPayload(market);

    await notifyQueue.add(
      'send-zero-conv-alert',
      { userId: market.userId, market, payload },
      {
        jobId: `zero-conv:${market.userId}:${market.operatorId}:${Math.floor(Date.now() / (Math.max(60, (cfg.cooldownMinutes || 60) * 60) * 1000))}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );

    const ttlSeconds = Math.max(60, (cfg.cooldownMinutes || 60) * 60);
    await redisService.set(cooldownKey, '1', ttlSeconds);
    queued += 1;
  }

  return { checked: zeroMarkets.length, queued };
};

const processNotifyJob = async (job) => {
  const { userId, payload } = job.data || {};
  if (!userId || !payload) return;
  const result = await alertsService.dispatchAlert(userId, payload);
  console.log(
    `${LOG_PREFIX} Alert dispatched for user=${userId} channels=${result.sentChannels.join(',') || 'none'}`,
  );
  return result;
};

export const startZeroConversionAlertWorker = async () => {
  if (checkWorker || notifyWorker) return;

  const connection = getBullConnection();
  const intervalMinutes = getConfig().alerts?.checkIntervalMinutes || 15;

  checkQueue = new Queue(CHECK_QUEUE_NAME, { connection });
  notifyQueue = new Queue(NOTIFY_QUEUE_NAME, { connection });

  checkQueue.on('error', (err) =>
    console.warn(`${LOG_PREFIX} CheckQueue error: ${err.message}`),
  );
  notifyQueue.on('error', (err) =>
    console.warn(`${LOG_PREFIX} NotifyQueue error: ${err.message}`),
  );

  checkWorker = new Worker(CHECK_QUEUE_NAME, processCheckJob, {
    connection,
    concurrency: 1,
  });
  notifyWorker = new Worker(NOTIFY_QUEUE_NAME, processNotifyJob, {
    connection,
    concurrency: 5,
  });

  checkWorker.on('failed', (job, err) =>
    console.error(`${LOG_PREFIX} Check job ${job?.id} failed: ${err.message}`),
  );
  notifyWorker.on('failed', (job, err) =>
    console.error(`${LOG_PREFIX} Notify job ${job?.id} failed: ${err.message}`),
  );

  await checkQueue.add(
    'check-zero-conversions',
    {},
    {
      repeat: { every: intervalMinutes * 60 * 1000 },
      jobId: 'zero-conv-repeatable-check',
      removeOnComplete: 20,
      removeOnFail: 50,
    },
  );

  console.log(
    `${LOG_PREFIX} BullMQ worker started (interval: every ${intervalMinutes} min)`,
  );
};

export const stopZeroConversionAlertWorker = async () => {
  await Promise.allSettled([
    checkWorker?.close(),
    notifyWorker?.close(),
    checkQueue?.close(),
    notifyQueue?.close(),
  ]);
  checkWorker = null;
  notifyWorker = null;
  checkQueue = null;
  notifyQueue = null;
};

export const enqueueTestAlert = async (userId) => {
  if (!notifyQueue) {
    throw new Error('Alert worker is not initialized');
  }
  const payload = {
    subject: '[WAP Manager] Test Zero-Conversion Alert',
    telegramHtml: [
      `✅ <b>WAP Manager Test Alert</b>`,
      `Your single Telegram/Email alert configuration is working via Redis + BullMQ.`,
    ].join('\n'),
    emailText:
      'WAP Manager Test Alert: Your single Telegram/Email alert configuration is working via Redis + BullMQ.',
    emailHtml: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5;">
        <h3 style="margin: 0 0 8px; color: #15803d;">✅ WAP Manager Test Alert</h3>
        <p style="margin: 0;">Your single Telegram/Email alert configuration is working via Redis + BullMQ.</p>
      </div>
    `,
  };

  const job = await notifyQueue.add(
    'send-test-alert',
    { userId, payload },
    {
      jobId: `zero-conv-test:${userId}:${Date.now()}`,
      attempts: 2,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 50,
      removeOnFail: 50,
    },
  );

  return { queued: true, jobId: job.id };
};
