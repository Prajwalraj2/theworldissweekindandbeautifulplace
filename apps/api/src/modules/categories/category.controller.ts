import type { Request, Response } from 'express';
import * as service from './category.service';

export async function list(req: Request, res: Response) {
  const asTree = req.query.tree === 'true';
  const data = asTree ? await service.getCategoryTree() : await service.listRootCategories();
  res.json({ success: true, data });
}

export async function getBySlug(req: Request, res: Response) {
  const data = await service.getCategoryBySlug(req.params.slug as string);
  res.json({ success: true, data });
}

export async function create(req: Request, res: Response) {
  const data = await service.createCategory(req.body);
  res.status(201).json({ success: true, data });
}

export async function update(req: Request, res: Response) {
  const data = await service.updateCategory(req.params.id as string, req.body);
  res.json({ success: true, data });
}

export async function remove(req: Request, res: Response) {
  await service.deleteCategory(req.params.id as string);
  res.json({ success: true, data: { deleted: true } });
}
