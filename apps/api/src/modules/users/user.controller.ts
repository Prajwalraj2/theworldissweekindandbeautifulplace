import type { Request, Response } from 'express';
import * as service from './user.service';
import { getLimit, getCursor } from '../../lib/pagination';

export async function getMe(req: Request, res: Response) {
  res.json({ success: true, data: await service.getMe(req.user!.id) });
}

export async function updateMe(req: Request, res: Response) {
  res.json({ success: true, data: await service.updateMe(req.user!.id, req.body) });
}

export async function list(req: Request, res: Response) {
  const role = typeof req.query.role === 'string' ? req.query.role : undefined;
  const { items, nextCursor, hasMore } = await service.listUsers(
    role,
    getCursor(req.query.cursor),
    getLimit(req.query.limit),
  );
  res.json({ success: true, data: items, meta: { nextCursor, hasMore } });
}

export async function setRole(req: Request, res: Response) {
  res.json({ success: true, data: await service.setRole(req.params.id as string, req.body.role) });
}

export async function remove(req: Request, res: Response) {
  await service.deleteUser(req.user!.id, req.params.id as string);
  res.json({ success: true, data: { deleted: true } });
}
