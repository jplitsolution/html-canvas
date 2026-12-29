import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import { uploadController } from './upload.controller.js';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WEBP, or GIF images are allowed'));
    }
    return cb(null, true);
  },
});

const router = Router();

router.post('/', authenticate, upload.single('file'), uploadController.upload);

export default router;
