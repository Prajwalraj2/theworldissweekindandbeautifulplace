import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../lib/errors';

/** Requires the authenticated user to hold one of the given roles. Use after requireAuth. */
export const requireRole =
  (...roles: string[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions'));
    }
    next();
  };
