import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as vendorsService from './vendors.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.listVendors(req.user.id);
    res.json({ success: true, data });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.createVendor(req.user.id, req.body || {});
    res.status(201).json({ success: true, data });
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.updateVendor(req.user.id, req.params.id, req.body || {});
    res.json({ success: true, data });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.deleteVendor(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

router.get(
  '/campaign/:campaignId',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.listCampaignVendors(req.user.id, req.params.campaignId);
    res.json({ success: true, data });
  }),
);

router.post(
  '/campaign/:campaignId',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.assignVendorToCampaign(
      req.user.id,
      req.params.campaignId,
      req.body || {},
    );
    res.status(201).json({ success: true, data });
  }),
);

router.delete(
  '/campaign/:campaignId/:vendorId',
  asyncHandler(async (req, res) => {
    const data = await vendorsService.removeVendorFromCampaign(
      req.user.id,
      req.params.campaignId,
      req.params.vendorId,
    );
    res.json({ success: true, data });
  }),
);

export default router;
