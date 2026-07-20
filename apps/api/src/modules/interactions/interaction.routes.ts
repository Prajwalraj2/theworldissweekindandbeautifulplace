import { Router } from 'express';
import * as controller from './interaction.controller';
import { asyncHandler } from '../../middleware/async-handler';
import { requireAuth } from '../../middleware/auth';

// Mounted at /api/v1/videos (after the videos router). These sub-paths don't
// collide with the videos routes, so requests fall through to here.
export const interactionsRouter = Router();

interactionsRouter.post('/:id/like', requireAuth, asyncHandler(controller.like));
interactionsRouter.post('/:id/save', requireAuth, asyncHandler(controller.save));
interactionsRouter.post('/:id/view', asyncHandler(controller.view)); // public
