import type { Request, Response, NextFunction } from 'express';
import type { ZodType } from 'zod';

/**
 * Validates a request part against a Zod schema. On success the parsed (coerced) body
 * replaces req.body. On failure returns a 400 with flattened field errors.
 * (Only body is reassigned — req.query/params are getters in Express 5.)
 */
export const validate =
  (schema: ZodType, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request',
          details: result.error.flatten(),
        },
      });
      return;
    }
    if (source === 'body') req.body = result.data;
    next();
  };
