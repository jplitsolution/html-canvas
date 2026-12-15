import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate, optionalAuth } from '../../common/middleware/auth.middleware.js';
import * as templatesService from './templates.service.js';

const router = Router();

router.get(
  '/prebuilt',
  asyncHandler(async (_req, res) => {
    const data = await templatesService.listPrebuiltTemplates();
    res.json({ success: true, data });
  }),
);

router.get(
  '/user',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await templatesService.listUserTemplates(req.user.id);
    res.json({ success: true, data });
  }),
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const data = await templatesService.getTemplateById(req.params.id, req.user?.id || null);
    res.json({ success: true, data });
  }),
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await templatesService.createUserTemplate(req.user.id, req.body || {});
    res.status(201).json({ success: true, data });
  }),
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await templatesService.deleteUserTemplate(req.user.id, req.params.id);
    res.json({ success: true, data });
  }),
);

export default router;
