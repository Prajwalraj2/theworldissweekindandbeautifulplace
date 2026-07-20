import type { Request, Response, NextFunction, RequestHandler } from 'express';

/** Wraps an async route so rejected promises are forwarded to the error handler. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
