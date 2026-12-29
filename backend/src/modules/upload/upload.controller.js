import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { uploadService } from './upload.service.js';

export const uploadController = {
  upload: asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        statusCode: 400,
        message: 'Please provide a file in the form field "file"',
      });
    }

    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    if (!file.mimetype || !allowed.has(file.mimetype)) {
      return res.status(400).json({
        statusCode: 400,
        message: 'Only JPEG, PNG, WEBP, or GIF images are allowed',
      });
    }
    if (file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        statusCode: 400,
        message: 'Image must be 5MB or smaller',
      });
    }

    const fileObj = {
      buffer: file.buffer,
      mimetype: file.mimetype,
      filename: file.originalname,
      originalname: file.originalname,
      size: file.size,
    };

    const uploadResult = await uploadService.uploadImage(fileObj);
    res.status(201).json({
      url: uploadResult.url,
      publicId: uploadResult.key,
      format: uploadResult.format,
      bytes: uploadResult.bytes,
    });
  }),
};
