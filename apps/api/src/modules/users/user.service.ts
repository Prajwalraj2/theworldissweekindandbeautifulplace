import { prisma } from '../../lib/db';
import { ApiError } from '../../lib/errors';
import { page } from '../../lib/pagination';
import type { UpdateMeInput } from './user.schemas';

const safeSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  image: true,
  createdAt: true,
} as const;

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: safeSelect });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.image !== undefined ? { image: input.image } : {}),
    },
    select: safeSelect,
  });
}

export async function listUsers(role: string | undefined, cursor: string | undefined, limit: number) {
  const rows = await prisma.user.findMany({
    where: role ? { role: role as never } : {},
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { ...safeSelect, _count: { select: { videos: true } } },
  });
  return page(rows, limit);
}

export async function setRole(id: string, role: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');
  return prisma.user.update({ where: { id }, data: { role: role as never }, select: safeSelect });
}

export async function deleteUser(actingUserId: string, id: string) {
  if (id === actingUserId) throw ApiError.badRequest('You cannot delete your own account');
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');
  await prisma.user.delete({ where: { id } });
}
