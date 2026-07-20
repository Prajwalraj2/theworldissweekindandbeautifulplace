import { Router } from 'express';
import * as controller from './category.controller';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../middleware/async-handler';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { createCategorySchema, updateCategorySchema } from './category.schemas';

export const categoriesRouter = Router();

// public reads
categoriesRouter.get('/', asyncHandler(controller.list));
categoriesRouter.get('/:slug', asyncHandler(controller.getBySlug));

// admin writes
categoriesRouter.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validate(createCategorySchema),
  asyncHandler(controller.create),
);
categoriesRouter.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validate(updateCategorySchema),
  asyncHandler(controller.update),
);
categoriesRouter.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(controller.remove),
);
