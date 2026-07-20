import type { Request, Response } from 'express';
import * as service from './moderation.service';
import { getLimit, getCursor } from '../../lib/pagination';

export async function queue(req: Request, res: Response) {
  const { items, nextCursor, hasMore } = await service.listQueue(
    getCursor(req.query.cursor),
    getLimit(req.query.limit),
  );
  res.json({ success: true, data: items, meta: { nextCursor, hasMore } });
}

export async function approve(req: Request, res: Response) {
  res.json({ success: true, data: await service.approve(req.params.id as string) });
}

export async function reject(req: Request, res: Response) {
  res.json({ success: true, data: await service.reject(req.params.id as string, req.body.reason) });
}
