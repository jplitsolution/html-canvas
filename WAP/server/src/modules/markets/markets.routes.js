import { Router } from 'express';
import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import * as marketsService from './markets.service.js';
import * as campaignsService from '../campaigns/campaigns.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await marketsService.listMarkets(req.user.id);
    res.json({ success: true, data });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await marketsService.createMarket(req.user.id, req.body || {});
    res.status(201).json({ success: true, data });
  }),
);

router.get(
  '/:countryCode/:operatorCode',
  asyncHandler(async (req, res) => {
    const op = await marketsService.findMarketByCodes(
      req.user.id,
      req.params.countryCode,
      req.params.operatorCode,
    );
    res.json({
      success: true,
      data: {
        id: op.id,
        countryId: op.countryId,
        countryName: op.country.name,
        countryCode: op.country.code,
        operatorName: op.name,
        operatorCode: op.code,
        zeroConvAlertEnabled: op.zeroConvAlertEnabled,
      },
    });
  }),
);

router.patch(
  '/:countryCode/:operatorCode',
  asyncHandler(async (req, res) => {
    const data = await marketsService.updateMarket(
      req.user.id,
      req.params.countryCode,
      req.params.operatorCode,
      req.body || {},
    );
    res.json({ success: true, data });
  }),
);

router.patch(
  '/:countryCode/:operatorCode/alert-toggle',
  asyncHandler(async (req, res) => {
    const data = await marketsService.toggleZeroConvAlert(
      req.user.id,
      req.params.countryCode,
      req.params.operatorCode,
      req.body?.enabled,
    );
    res.json({ success: true, data });
  }),
);

router.get(
  '/:countryCode/:operatorCode/campaigns',
  asyncHandler(async (req, res) => {
    const data = await marketsService.listMarketCampaigns(
      req.user.id,
      req.params.countryCode,
      req.params.operatorCode,
    );
    res.json({ success: true, data });
  }),
);

router.post(
  '/:countryCode/:operatorCode/campaigns',
  asyncHandler(async (req, res) => {
    const operator = await marketsService.findMarketByCodes(
      req.user.id,
      req.params.countryCode,
      req.params.operatorCode,
    );
    const data = await campaignsService.createCampaign(req.user.id, {
      ...req.body,
      operatorId: operator.id,
      country: operator.country.name,
      operator: operator.name,
    });
    res.status(201).json({ success: true, data });
  }),
);

export default router;
