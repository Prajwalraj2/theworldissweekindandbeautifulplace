import jwt from 'jsonwebtoken';
import { createHmac, randomBytes } from 'crypto';
import { env } from '../config/env';

export interface AccessPayload {
  sub: string; // user id
  role: string;
}

/** Signed, short-lived access token (stateless). */
export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign({ role: payload.role }, env.JWT_ACCESS_SECRET, {
    subject: payload.sub,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
  return { sub: String(decoded.sub), role: String(decoded.role) };
}

/** Opaque refresh token: the raw value goes to the client; only its HMAC is stored. */
export function generateRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export function hashRefreshToken(rawToken: string): string {
  return createHmac('sha256', env.JWT_REFRESH_SECRET).update(rawToken).digest('hex');
}
