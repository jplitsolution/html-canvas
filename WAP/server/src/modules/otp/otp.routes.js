import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as otpService from './otp.service.js';

const router = Router();

// WAP Funnel endpoints
router.post(
  '/send',
  asyncHandler(async (req, res) => {
    const data = await otpService.sendWapOtp(req.body || {});
    res.json({ success: true, data });
  }),
);

router.post(
  '/verify',
  asyncHandler(async (req, res) => {
    const data = await otpService.verifyWapOtp(req.body || {});
    res.json({ success: true, data });
  }),
);

// Admin Test endpoints
router.post(
  '/test-send',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await otpService.sendWapOtp(req.body || {});
    res.json({ success: true, data });
  }),
);

router.post(
  '/test-verify',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await otpService.verifyWapOtp(req.body || {});
    res.json({ success: true, data });
  }),
);

// API Expose (vendor-scoped and legacy campaign-scoped)
const pickInput = (req) => ({
  campaignId: req.params.campaignId,
  vendorId: req.params.vendorId || req.query.vid || req.body?.vid || null,
  phone: req.query.msisdn || req.query.phone || req.body?.msisdn || req.body?.phone,
  otp: req.query.otp || req.query.pin || req.body?.otp || req.body?.pin,
  txid: req.query.txid || req.body?.txid,
  clickId: req.query.click_id || req.body?.click_id,
  rcid: req.query.rcid || req.body?.rcid,
  campid: req.query.campid || req.body?.campid,
});

router.all(
  ['/:campaignId/:vendorId/checksub', '/:campaignId/checksub'],
  asyncHandler(async (req, res) => {
    const data = await otpService.exposeChecksub(pickInput(req));
    res.json({ success: true, data });
  }),
);

router.all(
  ['/:campaignId/:vendorId/send', '/:campaignId/send'],
  asyncHandler(async (req, res) => {
    const data = await otpService.exposeSendOtp(pickInput(req));
    res.json({ success: true, data });
  }),
);

router.all(
  ['/:campaignId/:vendorId/verify', '/:campaignId/verify'],
  asyncHandler(async (req, res) => {
    const data = await otpService.exposeVerifyOtp(pickInput(req));
    res.json({ success: true, data });
  }),
);

export default router;
