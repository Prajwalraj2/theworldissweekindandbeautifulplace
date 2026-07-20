import { prisma } from '../../lib/db';
import { ApiError } from '../../lib/errors';

type InteractionType = 'LIKE' | 'SAVE';

/** Toggle a like/save: creates it if absent, removes it if present. */
export async function toggle(userId: string, videoId: string, type: InteractionType) {
  const video = await prisma.video.findUnique({ where: { id: videoId }, select: { id: true } });
  if (!video) throw ApiError.notFound('Video not found');

  const existing = await prisma.interaction.findUnique({
    where: { userId_videoId_type: { userId, videoId, type: type as never } },
  });

  if (existing) {
    await prisma.interaction.delete({ where: { id: existing.id } });
    return { type, active: false };
  }
  await prisma.interaction.create({ data: { userId, videoId, type: type as never } });
  return { type, active: true };
}

/** Record a view (increments the denormalized counter). */
export async function recordView(videoId: string) {
  const video = await prisma.video.findUnique({ where: { id: videoId }, select: { id: true } });
  if (!video) throw ApiError.notFound('Video not found');
  const updated = await prisma.video.update({
    where: { id: videoId },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });
  return { viewCount: updated.viewCount };
}
