process.env.TZ = 'UTC';
import 'reflect-metadata';
import { initDatabase } from './database/index.js';
import { createApp } from './app.js';
import getConfig from './config/configuration.js';
import { searchService } from './modules/search/search.service.js';
import { startAnalyticsScheduler } from './modules/analytics/analytics.scheduler.js';
import { startDelayedChecksubWorker } from './modules/flow/delayed-checksub.worker.js';
import { startZeroConversionAlertWorker } from './modules/alerts/zero-conversion-alert.worker.js';

const start = async () => {
  try {
    const config = getConfig();
    const port = config.port || 3000;

    console.log('Initializing database connection...');
    await initDatabase();
    console.log('Database initialized successfully.');

    await searchService.init();
    if (String(process.env.DISABLE_WORKERS || '').toLowerCase() === 'true') {
      console.log('DISABLE_WORKERS=true — skipping analytics, delayed checksub, and alert background workers.');
    } else {
      startAnalyticsScheduler();
      startDelayedChecksubWorker();
      startZeroConversionAlertWorker().catch((err) =>
        console.warn('ZeroConversionAlertWorker startup skipped:', err.message),
      );
    }

    const app = await createApp();

    app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 Express Server running on http://localhost:${port}/api`);
      console.log(`📝 Daily access logs: ${config.accessLogs.dir}`);
      if (config.environment !== 'production') {
        console.log(
          `📚 Swagger Docs available at http://localhost:${port}/api/docs`,
        );
      }
    });
  } catch (err) {
    console.error('Fatal error during server startup:', err);
    process.exit(1);
  }
};

start();
