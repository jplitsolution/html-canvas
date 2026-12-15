import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as postbackService from './postback.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await postbackService.listPostbacks({ limit: req.query.limit });
    res.json({ success: true, data });
  }),
);

router.post(
  '/:id/fire',
  asyncHandler(async (req, res) => {
    const data = await postbackService.fireVendorPostback(req.params.id, {
      force: Boolean(req.body?.force),
    });
    res.json({ success: true, data });
  }),
);

export default router;
