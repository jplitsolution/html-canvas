import axios from 'axios';
import { redisService } from '../../common/services/redis.service.js';
import {
  createDummyDcbHandlers,
  createRedisBackedCache,
} from './dummy-dcb.js';
import { createDummyAsiacellHandlers } from './dummy-asiacell.js';

const dummyDcb = createDummyDcbHandlers({
  cache: createRedisBackedCache(redisService),
});

const dummyAsiacell = createDummyAsiacellHandlers({
  cache: createRedisBackedCache(redisService),
});

const getOtpFromRedis = async (mobile) => {
  return redisService.get(`otp:${mobile}`);
};

const saveOtpInRedis = async (mobile, otp) => {
  await redisService.set(`otp:${mobile}`, otp, 60 * 5);
  return otp;
};

const readMobile = (req) =>
  String(
    req.query?.msisdn ||
    req.query?.mobile ||
    req.query?.phone ||
    req.body?.msisdn ||
    req.body?.mobile ||
    req.body?.phone ||
    '',
  ).trim();

export const testController = {
  testUrlMethod: (req, res) => {
    const random = Math.random();
    if (random < 0.5) {
      return res.status(200).json({ success: true, message: 'Hello World' });
    } else if (random > 0.5) {
      return res.status(200).json({ success: false, message: 'Hello World' });
    } else {
      throw new Error('Test failed with 50% probability');
    }
  },

  testOtpMethod: async (req, res) => {
    try {
      const mobile = readMobile(req);
      if (!mobile) {
        return res
          .status(400)
          .json({ success: false, message: 'Mobile is required' });
      }
      const otp = Math.floor(100000 + Math.random() * 900000);
      console.log(
        `[Dummy OTP] authorization OTP for ${mobile}: ${otp}  (master OTP 1234 also works)`,
      );
      await saveOtpInRedis(mobile, otp);
      return res.status(200).json({
        success: true,
        responseCode: '0',
        message: 'OTP generated',
        otp: String(otp),
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  testOtpValidateMethod: async (req, res) => {
    try {
      const mobile = readMobile(req);
      const otp = String(req.query?.otp || req.body?.otp || '').trim();
      if (!mobile || !otp) {
        return res
          .status(400)
          .json({ success: false, message: 'Mobile and OTP are required' });
      }
      const savedOtp = await getOtpFromRedis(mobile);
      if (otp === '1234' || (savedOtp && String(otp) === String(savedOtp))) {
        return res
          .status(200)
          .json({ success: true, responseCode: '0', message: 'OTP validated' });
      }
      if (!savedOtp) {
        return res
          .status(400)
          .json({ success: false, responseCode: '1', message: 'OTP not found' });
      }
      return res
        .status(200)
        .json({ success: false, responseCode: '1', message: 'OTP validation failed' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  testChecksubMethod: (req, res) => {
    try {
      const mobile = readMobile(req);
      if (!mobile) {
        return res
          .status(400)
          .json({ success: false, message: 'Mobile is required' });
      }

      return res.status(200).json({
        success: true,
        responseCode: '0',
        msisdn: mobile,
        currentStatus: 'new',
        subscriptionStatus: 'new',
        status: 'new',
        reason: 'serviceNotExists',
        message: 'Dummy checksub',
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  testSubscribeMethod: (req, res) => {
    try {
      const mobile = readMobile(req);
      if (!mobile) {
        return res
          .status(400)
          .json({ success: false, message: 'Mobile is required' });
      }
      return res.status(200).json({
        success: true,
        responseCode: '0',
        response: 'SUCCESS',
        msisdn: mobile,
        currentStatus: 'active',
        subscriptionStatus: 'active',
        message: 'Dummy subscribe',
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  proxyDcbRequest: async (req, res) => {
    try {
      const { method = 'GET', url, data, params, headers = {} } = req.body || {};
      if (!url || !/^https?:\/\//i.test(url)) {
        return res.status(400).json({ error: 'Valid URL is required' });
      }
      const started = Date.now();
      const upstream = await axios({
        method: String(method).toUpperCase(),
        url,
        data,
        params,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        timeout: 30000,
        validateStatus: () => true,
      });
      return res.status(upstream.status).json({
        status: upstream.status,
        latencyMs: Date.now() - started,
        data: upstream.data,
      });
    } catch (err) {
      return res.status(502).json({
        error: err.message,
        details: err.response?.data || null,
      });
    }
  },

  dummyDcbDirectory: dummyDcb.directory,
  dummyDcbPublicConfig: dummyDcb.publicConfig,
  dummyDcbSubscriptions: dummyDcb.subscriptions,
  dummyDcbPincode: dummyDcb.pincode,
  dummyDcbConfirm: dummyDcb.confirm,

  dummyAsiacellService: dummyAsiacell.getService,
  dummyAsiacellGetJs: dummyAsiacell.getJs,
  dummyAsiacellSendPin: dummyAsiacell.sendPin,
  dummyAsiacellVerifyPin: dummyAsiacell.verifyPin,
  dummyAsiacellInfo: dummyAsiacell.getSubscriberInfo,
};
