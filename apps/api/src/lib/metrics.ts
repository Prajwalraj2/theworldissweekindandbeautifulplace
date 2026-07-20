import client from 'prom-client';
import type { Request, Response, NextFunction } from 'express';

export const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

/** Counts each response by method/route/status. */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {
  res.on('finish', () => {
    const route = req.route?.path ?? req.path;
    httpRequests.inc({ method: req.method, route, status: res.statusCode });
  });
  next();
}
