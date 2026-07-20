import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/db';
import { ApiError } from '../../lib/errors';
import { signAccessToken, generateRefreshToken, hashRefreshToken } from '../../lib/jwt';
import { env } from '../../config/env';
import type { RegisterInput, LoginInput } from './auth.schemas';

interface DbUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  image: string | null;
}

function toSafeUser(u: DbUser) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, image: u.image };
}

/** Sign an access token and persist a fresh (hashed) refresh token. */
async function issueTokens(user: { id: string; role: string }) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hashRefreshToken(refreshToken), expiresAt },
  });
  return { accessToken, refreshToken };
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw ApiError.conflict('Email already registered');

  const hashedPassword = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name ?? null, hashedPassword, role: 'USER' },
  });

  const tokens = await issueTokens(user);
  return { user: toSafeUser(user), ...tokens };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !user.hashedPassword) throw ApiError.unauthorized('Invalid credentials');

  const ok = await bcrypt.compare(input.password, user.hashedPassword);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');

  const tokens = await issueTokens(user);
  return { user: toSafeUser(user), ...tokens };
}

/** Rotate: validate the presented refresh token, revoke it, and issue a new pair. */
export async function refresh(rawToken: string) {
  const tokenHash = hashRefreshToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return issueTokens(stored.user);
}

export async function logout(rawToken: string) {
  const tokenHash = hashRefreshToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');
  return toSafeUser(user);
}
