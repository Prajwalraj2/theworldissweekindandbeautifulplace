import type { Request, Response } from 'express';
import * as service from './interaction.service';

export async function like(req: Request, res: Response) {
  res.json({ success: true, data: await service.toggle(req.user!.id, req.params.id as string, 'LIKE') });
}

export async function save(req: Request, res: Response) {
  res.json({ success: true, data: await service.toggle(req.user!.id, req.params.id as string, 'SAVE') });
}

export async function view(req: Request, res: Response) {
  res.json({ success: true, data: await service.recordView(req.params.id as string) });
}
