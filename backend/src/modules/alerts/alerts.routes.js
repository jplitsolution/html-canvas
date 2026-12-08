import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import { alertsController } from './alerts.controller.js';

const router = Router();

router.use(authenticate);

router.get('/settings', alertsController.getSettings);
router.put('/settings', alertsController.updateSettings);
router.post('/test', alertsController.sendTest);

export default router;
