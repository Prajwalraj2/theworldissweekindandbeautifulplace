import { prisma } from '../../lib/db';
import { ApiError } from '../../lib/errors';
import { slugify } from '../../lib/slug';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.schemas';

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  parentId: true,
  order: true,
  isActive: true,
} as const;

const countSelect = { _count: { select: { children: true, videos: true } } } as const;

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  order: number;
  isActive: boolean;
  children: CategoryNode[];
}

/** Find a slug based on `base` that doesn't collide (excluding `excludeId` on updates). */
async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = base || 'category';
  let candidate = root;
  let n = 1;
  for (;;) {
    const existing = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    n += 1;
    candidate = `${root}-${n}`;
  }
}

/** Is `candidateId` inside the subtree rooted at `ancestorId`? (walk up from candidate) */
async function isInSubtreeOf(candidateId: string, ancestorId: string): Promise<boolean> {
  let current: string | null = candidateId;
  while (current) {
    if (current === ancestorId) return true;
    const node: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: current },
      select: { parentId: true },
    });
    current = node?.parentId ?? null;
  }
  return false;
}

export function listRootCategories() {
  return prisma.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { order: 'asc' },
    select: { ...categorySelect, ...countSelect },
  });
}

export async function getCategoryTree() {
  const all = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
    select: categorySelect,
  });

  const byId = new Map<string, CategoryNode>();
  for (const c of all) byId.set(c.id, { ...c, children: [] });
  const roots: CategoryNode[] = [];

  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else if (!node.parentId) {
      roots.push(node);
    }
  }
  return roots;
}

export async function getCategoryBySlug(slug: string) {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: {
      ...categorySelect,
      children: {
        where: { isActive: true },
        orderBy: { order: 'asc' },
        select: { ...categorySelect, ...countSelect },
      },
    },
  });
  if (!category) throw ApiError.notFound('Category not found');

  // Build breadcrumb by walking up the parent chain.
  const breadcrumb: { id: string; name: string; slug: string }[] = [];
  let parentId = category.parentId;
  while (parentId) {
    const parent: { id: string; name: string; slug: string; parentId: string | null } | null =
      await prisma.category.findUnique({
        where: { id: parentId },
        select: { id: true, name: true, slug: true, parentId: true },
      });
    if (!parent) break;
    breadcrumb.unshift({ id: parent.id, name: parent.name, slug: parent.slug });
    parentId = parent.parentId;
  }

  return { ...category, breadcrumb };
}

export async function createCategory(input: CreateCategoryInput) {
  if (input.parentId) {
    const parent = await prisma.category.findUnique({ where: { id: input.parentId } });
    if (!parent) throw ApiError.badRequest('Parent category does not exist');
  }

  const slug = await uniqueSlug(slugify(input.name));
  return prisma.category.create({
    data: {
      name: input.name,
      slug,
      description: input.description ?? null,
      parentId: input.parentId ?? null,
      order: input.order ?? 0,
    },
    select: categorySelect,
  });
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Category not found');

  const data: Record<string, unknown> = {};

  if (input.name !== undefined && input.name !== existing.name) {
    data.name = input.name;
    data.slug = await uniqueSlug(slugify(input.name), id);
  }
  if (input.description !== undefined) data.description = input.description;
  if (input.order !== undefined) data.order = input.order;

  if (input.parentId !== undefined) {
    if (input.parentId === id) {
      throw ApiError.badRequest('A category cannot be its own parent');
    }
    if (input.parentId) {
      const parent = await prisma.category.findUnique({ where: { id: input.parentId } });
      if (!parent) throw ApiError.badRequest('Parent category does not exist');
      if (await isInSubtreeOf(input.parentId, id)) {
        throw ApiError.badRequest('Cannot move a category under one of its own descendants');
      }
    }
    data.parentId = input.parentId;
  }

  return prisma.category.update({ where: { id }, data, select: categorySelect });
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    select: { id: true, _count: { select: { children: true, videos: true } } },
  });
  if (!category) throw ApiError.notFound('Category not found');
  if (category._count.children > 0) {
    throw ApiError.conflict('Cannot delete a category that has subcategories');
  }
  if (category._count.videos > 0) {
    throw ApiError.conflict('Cannot delete a category that has videos assigned');
  }
  await prisma.category.delete({ where: { id } });
}
