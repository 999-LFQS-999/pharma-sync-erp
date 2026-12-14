import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authenticateJwt } from './middleware/auth.js';
import { createPublicRouter } from './routes/public.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createPosRouter } from './routes/pos.routes.js';
import { createBillingRouter } from './routes/billing.routes.js';
import { createInventoryRouter } from './routes/inventory.routes.js';
import { createAccountingRouter } from './routes/accounting.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';

export function createApp({ db, jwtSecret, corsOrigin = '*' }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'pharmasync-erp-api', version: '2.0.0' });
  });

  app.use('/api/public', createPublicRouter(db));
  app.use('/api/auth', createAuthRouter(db, jwtSecret));

  const requireAuth = authenticateJwt(jwtSecret);
  app.use('/api/pos', requireAuth, createPosRouter(db));
  app.use('/api/invoices', requireAuth, createBillingRouter(db));
  app.use('/api/inventory', requireAuth, createInventoryRouter(db));
  app.use('/api/accounting', requireAuth, createAccountingRouter(db));
  app.use('/api/admin', requireAuth, createAdminRouter(db));

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Error interno del servidor' });
  });

  return app;
}
