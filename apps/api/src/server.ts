import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { logger } from './lib/logger';
import { corsOrigins } from './config/env';
import { prisma } from './lib/db';
import { ApiError } from './lib/errors';
import { metricsMiddleware, register } from './lib/metrics';
import { authRouter } from './modules/auth/auth.routes';
import { categoriesRouter } from './modules/categories/category.routes';
import { videosRouter } from './modules/videos/video.routes';
import { interactionsRouter } from './modules/interactions/interaction.routes';
import { moderationRouter } from './modules/moderation/moderation.routes';
import { usersRouter } from './modules/users/user.routes';

/**
 * Builds the Express app. Feature routers get mounted under /api/v1 as they are built
 * (auth, users, categories, videos, ...). See docs/BACKEND_DESIGN.md §3-4.
 */
export function createServer(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '1mb' }));
  app.use(pinoHttp({ logger }));
  app.use(metricsMiddleware);

  // --- health / ops ---
  app.get('/api/v1/health', (_req: Request, res: Response) => {
    res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
  });

  // readiness: verifies the database is reachable
  app.get('/api/v1/ready', async (_req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, data: { db: 'up' } });
    } catch (err) {
      logger.error(err, 'readiness check failed');
      res.status(503).json({
        success: false,
        error: { code: 'NOT_READY', message: 'Database unreachable' },
      });
    }
  });

  // Prometheus metrics
  app.get('/api/v1/metrics', async (_req: Request, res: Response) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  // --- feature routers ---
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/videos', videosRouter);
  app.use('/api/v1/videos', interactionsRouter); // like/save/view — falls through from videosRouter
  app.use('/api/v1/moderation', moderationRouter);
  app.use('/api/v1/users', usersRouter);

  // --- 404 ---
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  // --- central error handler ---
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
      return;
    }
    logger.error(err);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL', message: 'Something went wrong' },
    });
  });

  return app;
}
