import { Router } from 'express';
import { publicRateLimit } from '../../common/guards/public-rate-limit.guard.js';
import { flowController } from './flow.controller.js';

const router = Router();

router.get('/detect-msisdn', publicRateLimit, flowController.detectMsisdn);
// Browser Safaricom HE completion (msisdn + he_token/he_msisdn log payloads).
router.post('/detect-msisdn', publicRateLimit, flowController.detectMsisdn);
router.get('/entry', publicRateLimit, flowController.entry);
router.get('/page', publicRateLimit, flowController.page);
router.post('/transition', publicRateLimit, flowController.transition);
router.post('/priority-check', publicRateLimit, flowController.priorityCheck);
router.get('/dcb/config', publicRateLimit, flowController.dcbConfig);
router.post(
  '/dcb/manual-check',
  publicRateLimit,
  flowController.dcbManualCheck,
);
// Vendor-scoped DCB API expose (config / billing PIN send/confirm) — before generic /dcb/*
router.get(
  '/dcb/:campaignId/:vendorId/config',
  publicRateLimit,
  flowController.dcbExposeConfig,
);
router.post(
  '/dcb/:campaignId/:vendorId/config',
  publicRateLimit,
  flowController.dcbExposeConfig,
);
router.post(
  '/dcb/:campaignId/:vendorId/pincode',
  publicRateLimit,
  flowController.dcbExposePincode,
);
router.get(
  '/dcb/:campaignId/:vendorId/pincode',
  publicRateLimit,
  flowController.dcbExposePincode,
);
router.post(
  '/dcb/:campaignId/:vendorId/confirm',
  publicRateLimit,
  flowController.dcbExposeConfirm,
);
router.get(
  '/dcb/:campaignId/:vendorId/confirm',
  publicRateLimit,
  flowController.dcbExposeConfirm,
);
router.get(
  '/dcb/:campaignId/:vendorId/status',
  publicRateLimit,
  flowController.dcbExposeStatus,
);
router.post(
  '/dcb/:campaignId/:vendorId/status',
  publicRateLimit,
  flowController.dcbExposeStatus,
);
router.get(
  '/dcb/:campaignId/:vendorId/screen',
  publicRateLimit,
  flowController.dcbExposeScreen,
);
router.post('/dcb/pincode', publicRateLimit, flowController.dcbPincode);
router.post('/dcb/confirm', publicRateLimit, flowController.dcbConfirm);
router.get('/dcb/status', publicRateLimit, flowController.dcbStatus);
router.post('/dcb/status', publicRateLimit, flowController.dcbStatus);
router.get('/callback', publicRateLimit, flowController.callback);
router.post('/callback', publicRateLimit, flowController.callback);
router.post(
  '/register-postback',
  publicRateLimit,
  flowController.registerPostback,
);

// Legacy Orange BF vendor APIs (campid query/body) — registered first so
// /orange-bf/otp/send is not captured by /orange-bf/:campaignId/:vendorId/...
router.post('/orange-bf/check', publicRateLimit, flowController.orangeBfCheck);
router.get('/orange-bf/check', publicRateLimit, flowController.orangeBfCheck);
router.post('/orange-bf/otp/send', publicRateLimit, flowController.orangeBfSendOtp);
router.get('/orange-bf/otp/send', publicRateLimit, flowController.orangeBfSendOtp);
router.post('/orange-bf/otp/verify', publicRateLimit, flowController.orangeBfVerifyOtp);
router.get('/orange-bf/otp/verify', publicRateLimit, flowController.orangeBfVerifyOtp);
router.post('/orange-bf/unsub', publicRateLimit, flowController.orangeBfUnsub);
router.get('/orange-bf/unsub', publicRateLimit, flowController.orangeBfUnsub);

// Orange Burkina Faso vendor-scoped API expose (campaignId + vendorId in path)
router.post(
  '/orange-bf/:campaignId/:vendorId/check',
  publicRateLimit,
  flowController.orangeBfCheck,
);
router.get(
  '/orange-bf/:campaignId/:vendorId/check',
  publicRateLimit,
  flowController.orangeBfCheck,
);
router.post(
  '/orange-bf/:campaignId/:vendorId/otp/send',
  publicRateLimit,
  flowController.orangeBfSendOtp,
);
router.get(
  '/orange-bf/:campaignId/:vendorId/otp/send',
  publicRateLimit,
  flowController.orangeBfSendOtp,
);
router.post(
  '/orange-bf/:campaignId/:vendorId/otp/verify',
  publicRateLimit,
  flowController.orangeBfVerifyOtp,
);
router.get(
  '/orange-bf/:campaignId/:vendorId/otp/verify',
  publicRateLimit,
  flowController.orangeBfVerifyOtp,
);
router.post(
  '/orange-bf/:campaignId/:vendorId/unsub',
  publicRateLimit,
  flowController.orangeBfUnsub,
);
router.get(
  '/orange-bf/:campaignId/:vendorId/unsub',
  publicRateLimit,
  flowController.orangeBfUnsub,
);

// Asiacell Iraq (Beecell) Endpoints
router.get('/asiacell/js', publicRateLimit, flowController.asiacellGetJs);
router.post('/asiacell/send-pin', publicRateLimit, flowController.asiacellSendPin);
router.post('/asiacell/verify-pin', publicRateLimit, flowController.asiacellVerifyPin);
router.get('/asiacell/info', publicRateLimit, flowController.asiacellInfo);

// Asiacell Iraq (Beecell) Vendor API Expose Endpoints
router.get('/asiacell/:campaignId/:vendorId/js', publicRateLimit, flowController.asiacellExposeGetJs);
router.post('/asiacell/:campaignId/:vendorId/js', publicRateLimit, flowController.asiacellExposeGetJs);
router.post('/asiacell/:campaignId/:vendorId/send-pin', publicRateLimit, flowController.asiacellExposeSendPin);
router.post('/asiacell/:campaignId/:vendorId/verify-pin', publicRateLimit, flowController.asiacellExposeVerifyPin);
router.get('/asiacell/:campaignId/:vendorId/info', publicRateLimit, flowController.asiacellExposeInfo);
router.post('/asiacell/:campaignId/:vendorId/info', publicRateLimit, flowController.asiacellExposeInfo);
router.get('/asiacell/:campaignId/:vendorId/checksub', publicRateLimit, flowController.asiacellExposeInfo);
router.post('/asiacell/:campaignId/:vendorId/checksub', publicRateLimit, flowController.asiacellExposeInfo);

export default router;
