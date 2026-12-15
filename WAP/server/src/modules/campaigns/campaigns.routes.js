import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as campaignsService from './campaigns.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.listCampaigns(req.user.id);
    res.json({ success: true, data });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.createCampaign(req.user.id, req.body || {});
    res.status(201).json({ success: true, data });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.getCampaignById(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.updateCampaign(req.user.id, req.params.id, req.body || {});
    res.json({ success: true, data });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.softDeleteCampaign(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

router.post(
  '/:id/apply-defaults',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.applyDefaultPagesToCampaign(
      req.user.id,
      req.params.id,
      req.body?.verificationMode,
    );
    res.json({ success: true, data });
  }),
);

router.get(
  '/:id/pages/:pageType',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.getCampaignPage(
      req.user.id,
      req.params.id,
      req.params.pageType,
    );
    res.json({ success: true, data });
  }),
);

router.patch(
  '/:id/pages/:pageType',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.saveCampaignPage(
      req.user.id,
      req.params.id,
      req.params.pageType,
      req.body || {},
    );
    res.json({ success: true, data });
  }),
);

router.get(
  '/:id/flow',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.getCampaignFlow(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

router.put(
  '/:id/flow',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.saveCampaignFlow(
      req.user.id,
      req.params.id,
      req.body || {},
    );
    res.json({ success: true, data });
  }),
);

router.get(
  '/:id/api-config',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.getApiConfig(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

router.patch(
  '/:id/api-config',
  asyncHandler(async (req, res) => {
    const data = await campaignsService.upsertApiConfig(
      req.user.id,
      req.params.id,
      req.body || {},
    );
    res.json({ success: true, data });
  }),
);

export default router;
