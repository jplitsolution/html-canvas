import 'reflect-metadata';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { initDatabase } from './infra/database.js';
import { getRedisClient } from './infra/redis.js';
import { runBootstrapSeeds } from './database/seeds/bootstrap.seed.js';

process.env.TZ = 'UTC';

async function bootstrap() {
  await initDatabase();
  getRedisClient();
  await runBootstrapSeeds();

  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[wap-server] listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[wap-server] fatal startup error:', err);
  process.exit(1);
});
