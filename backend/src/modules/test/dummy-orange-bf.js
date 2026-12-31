import { createMemoryCache } from './dummy-asiacell.js';

const readMobile = (req) =>
  String(
    req.query?.msisdn ||
      req.query?.mobile ||
      req.query?.phone ||
      req.body?.msisdn ||
      req.body?.mobile ||
      req.body?.phone ||
      '',
  ).replace(/\D/g, '');

export function createDummyOrangeBfHandlers({
  cache = createMemoryCache(),
  validOtp = '1234',
} = {}) {
  const checksub = async (req, res) => {
    const msisdn = readMobile(req);
    if (!msisdn) {
      return res.status(400).json({
        responseCode: '500',
        responseMessage: 'msisdn is required',
      });
    }
    const forced = String(req.query?.status || req.body?.status || '')
      .trim()
      .toLowerCase();
    const stored = String((await cache.get(`orange_bf:sub:${msisdn}`)) || '')
      .trim()
      .toLowerCase();
    const status = forced || stored || 'new';
    const active = status === 'active';
    return res.status(200).json({
      responseCode: '0',
      responseMessage: 'Success',
      transactionId: `chk-${msisdn}`,
      data: {
        msisdn,
        subscriptionStatus: active ? 'active' : status,
        currentStatus: active ? 'active' : status,
        status: active ? 'active' : status,
      },
    });
  };

  const generateOtp = async (req, res) => {
    const msisdn = readMobile(req);
    if (!msisdn) {
      return res.status(400).json({
        responseCode: '500',
        responseMessage: 'msisdn is required',
      });
    }
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    await cache.set(`orange_bf:otp:${msisdn}`, otp, 300);
    console.log(
      `[Dummy Orange BF] OTP for ${msisdn}: ${otp}  (master OTP ${validOtp} also works)`,
    );
    return res.status(200).json({
      responseCode: '0',
      responseMessage: 'OTP generated',
      transactionId: `otp-${msisdn}-${Date.now()}`,
      otp,
    });
  };

  const validateOtp = async (req, res) => {
    const msisdn = readMobile(req);
    const otp = String(req.query?.otp || req.body?.otp || '').trim();
    if (!msisdn || !otp) {
      return res.status(400).json({
        responseCode: '500',
        responseMessage: 'msisdn and otp are required',
      });
    }
    const saved = await cache.get(`orange_bf:otp:${msisdn}`);
    if (otp === validOtp || (saved && String(otp) === String(saved))) {
      await cache.set(`orange_bf:sub:${msisdn}`, 'active', 3600);
      return res.status(200).json({
        responseCode: '0',
        responseMessage: 'OTP validated',
        transactionId: `otp-${msisdn}`,
      });
    }
    return res.status(200).json({
      responseCode: saved ? '1002' : '1001',
      responseMessage: saved ? 'OTP value does not match' : 'OTP is invalid or expired',
    });
  };

  const unsub = async (req, res) => {
    const msisdn = readMobile(req);
    if (!msisdn) {
      return res.status(400).json({
        responseCode: '500',
        responseMessage: 'msisdn is required',
      });
    }
    await cache.set(`orange_bf:sub:${msisdn}`, 'inactive', 3600);
    return res.status(200).json({
      responseCode: '0',
      responseMessage: 'Unsubscribed',
      transactionId: `unsub-${msisdn}`,
    });
  };

  const sync = async (req, res) => {
    const msisdn = readMobile(req);
    if (!msisdn) {
      return res.status(400).json({
        responseCode: '500',
        responseMessage: 'msisdn is required',
      });
    }
    await cache.set(`orange_bf:sub:${msisdn}`, 'active', 3600);
    return res.status(200).json({
      responseCode: '0',
      responseMessage: 'Subscription synced',
      transactionId: `sync-${msisdn}`,
    });
  };

  return { checksub, generateOtp, validateOtp, unsub, sync };
}
