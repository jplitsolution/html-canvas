process.env.TZ = 'UTC';
import 'reflect-metadata';
import { initDatabase, getDataSource } from './database/index.js';
import { createApp } from './app.js';
import getConfig from './config/configuration.js';
import { searchService } from './modules/search/search.service.js';
import {
  startAnalyticsScheduler,
  stopAnalyticsScheduler,
} from './modules/analytics/analytics.scheduler.js';
import {
  startDelayedChecksubWorker,
  stopDelayedChecksubWorker,
} from './modules/flow/delayed-checksub.worker.js';
import {
  startZeroConversionAlertWorker,
  stopZeroConversionAlertWorker,
} from './modules/alerts/zero-conversion-alert.worker.js';
import { assertJwtSecretConfigured } from './common/middleware/auth.middleware.js';
import { redisService } from './common/services/redis.service.js';

const start = async () => {
  try {
    const config = getConfig();
    assertJwtSecretConfigured();
    const port = config.port || 3000;

    console.log('Initializing database connection...');
    await initDatabase();
    console.log('Database initialized successfully.');

    await searchService.init();
    startAnalyticsScheduler();
    startDelayedChecksubWorker();
    startZeroConversionAlertWorker().catch((err) =>
      console.warn('ZeroConversionAlertWorker startup skipped:', err.message),
    );

    const app = await createApp();

    const server = app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 Express Server running on http://localhost:${port}/api`);
      console.log(`📝 Daily access logs: ${config.accessLogs.dir}`);
      if (config.environment !== 'production') {
        console.log(
          `📚 Swagger Docs available at http://localhost:${port}/api/docs`,
        );
      }
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down`);
      server.close();
      stopAnalyticsScheduler();
      stopDelayedChecksubWorker();
      await stopZeroConversionAlertWorker().catch(() => {});
      await redisService.disconnect().catch(() => {});
      try {
        const ds = getDataSource();
        if (ds?.isInitialized) await ds.destroy();
      } catch {
        // already closed
      }
      process.exit(0);
    };

    process.on('SIGTERM', () => {
      void shutdown('SIGTERM');
    });
    process.on('SIGINT', () => {
      void shutdown('SIGINT');
    });
  } catch (err) {
    console.error('Fatal error during server startup:', err);
    process.exit(1);
  }
};

start();
