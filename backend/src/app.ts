import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { env, isProd } from './env.js';
import { logger } from './logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { metricsMiddleware, metricsRouter } from './modules/metrics/metrics.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { incomeRouter } from './modules/income/income.routes.js';
import { expensesRouter } from './modules/expenses/expenses.routes.js';
import { budgetsRouter } from './modules/budgets/budgets.routes.js';
import { investmentsRouter } from './modules/investments/investments.routes.js';
import { goalsRouter } from './modules/goals/goals.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    cors({
      origin: env.APP_ORIGIN,
      credentials: true
    })
  );
  app.use(helmet());
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.use(pinoHttp({ logger }));
  app.use(metricsMiddleware);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/healthz', (_req, res) => res.json({ ok: true, env: env.NODE_ENV }));
  app.use('/metrics', metricsRouter);

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/income', incomeRouter);
  app.use('/api/expenses', expensesRouter);
  app.use('/api/budgets', budgetsRouter);
  app.use('/api/investments', investmentsRouter);
  app.use('/api/goals', goalsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/analytics', analyticsRouter);

  app.use(errorHandler({ exposeErrors: !isProd }));
  return app;
}

