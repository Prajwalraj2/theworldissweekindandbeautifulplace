import { Router } from 'express';
import * as controller from './moderation.controller';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../middleware/async-handler';
import { requireAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { rejectSchema } from './moderation.schemas';

export const moderationRouter = Router();

moderationRouter.use(requireAuth, requireRole('MODERATOR', 'ADMIN'));

moderationRouter.get('/queue', asyncHandler(controller.queue));
moderationRouter.post('/:id/approve', asyncHandler(controller.approve));
moderationRouter.post('/:id/reject', validate(rejectSchema), asyncHandler(controller.reject));
