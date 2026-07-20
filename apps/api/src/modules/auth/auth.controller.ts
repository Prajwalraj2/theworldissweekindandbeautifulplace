import type { Request, Response } from 'express';
import * as authService from './auth.service';

export async function register(req: Request, res: Response) {
  const result = await authService.register(req.body);
  res.status(201).json({ success: true, data: result });
}

export async function login(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.json({ success: true, data: result });
}

export async function refresh(req: Request, res: Response) {
  const result = await authService.refresh(req.body.refreshToken);
  res.json({ success: true, data: result });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.body.refreshToken);
  res.json({ success: true, data: { loggedOut: true } });
}

export async function me(req: Request, res: Response) {
  const result = await authService.getMe(req.user!.id);
  res.json({ success: true, data: result });
}
