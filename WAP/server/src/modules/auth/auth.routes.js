import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as authService from './auth.service.js';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = await authService.registerAdmin(req.body || {});
    res.status(201).json({ success: true, data });
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = await authService.login(req.body || {});
    res.json({ success: true, data });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await authService.getMe(req.user.id);
    res.json({ success: true, data });
  }),
);

router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await authService.changePassword(req.user.id, req.body || {});
    res.json({ success: true, data });
  }),
);

export default router;
