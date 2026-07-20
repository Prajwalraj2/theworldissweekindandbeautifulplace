import { prisma } from '../../lib/db';
import { ApiError } from '../../lib/errors';
import { page } from '../../lib/pagination';

const queueSelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  createdAt: true,
  createdBy: { select: { id: true, email: true } },
  categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
} as const;

export async function listQueue(cursor: string | undefined, limit: number) {
  const rows = await prisma.video.findMany({
    where: { moderation: 'PENDING' },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: queueSelect,
  });
  const p = page(rows, limit);
  return { ...p, items: p.items.map((v) => ({ ...v, categories: v.categories.map((c) => c.category) })) };
}

export async function approve(id: string) {
  const video = await prisma.video.findUnique({ where: { id } });
  if (!video) throw ApiError.notFound('Video not found');
  return prisma.video.update({
    where: { id },
    data: {
      moderation: 'APPROVED',
      moderationReason: null,
      // publish now if the transcode has already finished
      ...(video.status === 'READY' ? { publishedAt: new Date() } : {}),
    },
    select: { id: true, slug: true, moderation: true, publishedAt: true },
  });
}

export async function reject(id: string, reason: string) {
  const video = await prisma.video.findUnique({ where: { id } });
  if (!video) throw ApiError.notFound('Video not found');
  return prisma.video.update({
    where: { id },
    data: { moderation: 'REJECTED', moderationReason: reason, publishedAt: null },
    select: { id: true, slug: true, moderation: true, moderationReason: true },
  });
}
