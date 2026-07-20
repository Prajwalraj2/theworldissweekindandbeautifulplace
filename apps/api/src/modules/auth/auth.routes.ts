import { Router } from 'express';
import * as controller from './auth.controller';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../middleware/async-handler';
import { requireAuth } from '../../middleware/auth';
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), asyncHandler(controller.register));
authRouter.post('/login', validate(loginSchema), asyncHandler(controller.login));
authRouter.post('/refresh', validate(refreshSchema), asyncHandler(controller.refresh));
authRouter.post('/logout', validate(logoutSchema), asyncHandler(controller.logout));
authRouter.get('/me', requireAuth, asyncHandler(controller.me));
