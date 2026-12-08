import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { alertsService } from './alerts.service.js';
import { enqueueTestAlert } from './zero-conversion-alert.worker.js';

export const alertsController = {
  getSettings: asyncHandler(async (req, res) => {
    const data = await alertsService.getAlertSettings(req.user.id);
    res.json(data);
  }),

  updateSettings: asyncHandler(async (req, res) => {
    const data = await alertsService.upsertAlertSettings(
      req.user.id,
      req.body || {},
    );
    res.json(data);
  }),

  sendTest: asyncHandler(async (req, res) => {
    const data = await enqueueTestAlert(req.user.id);
    res.status(202).json(data);
  }),
};
