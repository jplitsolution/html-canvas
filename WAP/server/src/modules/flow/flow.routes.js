import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import * as flowService from './flow.service.js';

const router = Router();

const reqMeta = (req) => ({
  ip: req.ip,
  userAgent: req.headers['user-agent'] || '',
  landingUrl: req.headers.referer || '',
});

router.get(
  '/entry',
  asyncHandler(async (req, res) => {
    const data = await flowService.getFlowEntry(req.query || {}, reqMeta(req));
    res.json({ success: true, data });
  }),
);

router.get(
  '/page',
  asyncHandler(async (req, res) => {
    const data = await flowService.getFlowPage(req.query || {});
    res.json({ success: true, data });
  }),
);

router.all(
  '/detect-msisdn',
  asyncHandler(async (req, res) => {
    const data = await flowService.detectMsisdn(
      { ...(req.query || {}), ...(req.body || {}), headers: req.headers },
      reqMeta(req),
    );
    res.json({ success: true, data });
  }),
);

router.post(
  '/transition',
  asyncHandler(async (req, res) => {
    const data = await flowService.transitionFlow(req.body || {});
    res.json({ success: true, data });
  }),
);

router.all(
  '/callback',
  asyncHandler(async (req, res) => {
    const data = await flowService.handleOperatorCallback({
      ...(req.query || {}),
      ...(req.body || {}),
    });
    res.json({ success: true, data });
  }),
);

export default router;
