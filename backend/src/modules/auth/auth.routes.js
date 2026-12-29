import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import { publicRateLimit } from '../../common/guards/public-rate-limit.guard.js';
import { authController } from './auth.controller.js';

const router = Router();

router.post('/register', publicRateLimit, authController.register);
router.post('/login', publicRateLimit, authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);
router.post('/change-password', authenticate, authController.changePassword);

export default router;
