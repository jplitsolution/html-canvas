import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import { registerRoutes } from './routes/index.js';
import { errorHandler } from './common/middleware/error.middleware.js';
import { UPLOADS_DIR } from './modules/uploads/uploads.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return cb(null, true);
        }
        if (env.corsOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/api/media', express.static(UPLOADS_DIR));

  app.get(['/api', '/api/health'], (_req, res) => {
    res.json({ ok: true, service: 'wap-server', env: env.nodeEnv });
  });

  registerRoutes(app);
  app.use(errorHandler);

  return app;
}
