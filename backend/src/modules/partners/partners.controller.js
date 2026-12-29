import { asyncHandler } from '../../common/middleware/asyncHandler.js';
import { partnersService } from './partners.service.js';
import { postbackService } from './postback.service.js';
import { writeDayReportFile } from './helpers/postback-day-report-file.js';
import { formatExportCsv } from './helpers/postback-export.js';
import { parseReportQuery } from './helpers/report-filters.js';
import { dailyStatsService } from '../analytics/daily-stats.service.js';
import { runDelayedChecksubNow } from '../flow/delayed-checksub.worker.js';

export const partnersController = {
  listVendors: asyncHandler(async (req, res) => {
    const data = await partnersService.listVendors(req.user.id);
    res.json(data);
  }),

  createVendor: asyncHandler(async (req, res) => {
    const data = await partnersService.createVendor(req.body || {}, req.user.id);
    res.status(201).json(data);
  }),

  getVendor: asyncHandler(async (req, res) => {
    const data = await partnersService.getVendor(req.params.id, req.user.id);
    res.json(data);
  }),

  updateVendor: asyncHandler(async (req, res) => {
    const data = await partnersService.updateVendor(
      req.params.id,
      req.body || {},
      req.user.id,
    );
    res.json(data);
  }),

  removeVendor: asyncHandler(async (req, res) => {
    await partnersService.removeVendor(req.params.id, req.user.id);
    res.json({ message: 'Vendor deleted' });
  }),

  postbacksSummary: asyncHandler(async (req, res) => {
    const data = await dailyStatsService.getDashboardSummary(
      req.user.id,
      req.query || {},
    );
    res.json(data);
  }),

  postbacksStats: asyncHandler(async (req, res) => {
    const data = await dailyStatsService.getReport(req.user.id, req.query || {});
    res.json(data);
  }),

  listPostbacks: asyncHandler(async (req, res) => {
    const data = await postbackService.listPostbacks(req.user.id, req.query || {});
    res.json(data);
  }),

  postbackStatusOptions: asyncHandler(async (req, res) => {
    const data = await postbackService.listStatusOptions(req.user.id);
    res.json(data);
  }),

  getPostback: asyncHandler(async (req, res) => {
    const data = await postbackService.getPostbackById(
      req.params.id,
      req.user.id,
    );
    res.json(data);
  }),

  firePostback: asyncHandler(async (req, res) => {
    const force =
      req.body?.force === true ||
      req.body?.force === '1' ||
      String(req.query?.force || '') === '1';
    const data = await postbackService.fireManualPostback(
      req.params.id,
      req.user.id,
      { force },
    );
    res.json(data);
  }),

  runChecksubNow: asyncHandler(async (req, res) => {
    await postbackService.getPostbackById(req.params.id, req.user.id);
    const { runDelayedChecksubNow } = await import('../flow/delayed-checksub.worker.js');
    const result = await runDelayedChecksubNow(req.params.id);
    res.json(result);
  }),

  postbacksDayReport: asyncHandler(async (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    if (format === 'csv') {
      return postbackService.streamDayReportCsv(req.user.id, req.query || {}, res);
    }

    const data = await postbackService.getDayReport(req.user.id, req.query || {});
    const exportOpts = parseReportQuery(req.query || {});
    const range = {
      from: data.from || data.date,
      to: data.to || data.date,
      exportType: exportOpts.exportType,
    };
    const writeFile =
      format !== 'json' ||
      String(req.query.writeFile || '') === '1';
    let file = null;
    let csvFile = null;
    let fileError = null;
    if (writeFile) {
      try {
        file = await writeDayReportFile(data.text, range);
        if (format === 'json') {
          const csv = formatExportCsv(data, exportOpts, data.timezone);
          csvFile = await writeDayReportFile(csv, range, undefined, 'csv');
        }
      } catch (err) {
        fileError = err?.message || 'Failed to write log file on server';
      }
    }

    if (format === 'txt' || format === 'text') {
      const name = file?.filename || `postback-${exportOpts.exportType}-${range.from}.txt`;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
      return res.send(data.text || '');
    }

    const rest = { ...data };
    delete rest.text;
    res.json({ ...rest, file, csvFile, fileError });
  }),
};
