import authRoutes from '../modules/auth/auth.routes.js';
import marketsRoutes from '../modules/markets/markets.routes.js';
import campaignsRoutes from '../modules/campaigns/campaigns.routes.js';
import templatesRoutes from '../modules/templates/templates.routes.js';
import uploadsRoutes from '../modules/uploads/uploads.routes.js';
import flowRoutes from '../modules/flow/flow.routes.js';
import vendorsRoutes from '../modules/vendors/vendors.routes.js';
import postbacksRoutes from '../modules/vendors/postbacks.routes.js';
import otpRoutes from '../modules/otp/otp.routes.js';
import testRoutes from '../modules/test/test.routes.js';

export function registerRoutes(app) {
  app.use('/api/auth', authRoutes);
  app.use('/api/markets', marketsRoutes);
  app.use('/api/campaigns', campaignsRoutes);
  app.use('/api/templates', templatesRoutes);
  app.use('/api/uploads', uploadsRoutes);
  app.use('/api/flow', flowRoutes);
  app.use('/api/vendors', vendorsRoutes);
  app.use('/api/postbacks', postbacksRoutes);
  app.use('/api/otp', otpRoutes);
  app.use('/api/test', testRoutes);
}
