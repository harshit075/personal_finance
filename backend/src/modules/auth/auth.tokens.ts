import jwt from 'jsonwebtoken';
import { env, isProd } from '../../env.js';

export type AccessTokenPayload = { sub: string; role: 'user' | 'admin' };

export function signAccessToken(payload: AccessTokenPayload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL_SECONDS });
}

export function signRefreshToken(payload: { sub: string; jti: string }) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_TTL_SECONDS });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload & jwt.JwtPayload;
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as { sub: string; jti: string } & jwt.JwtPayload;
}

export function cookieOptions() {
  const secure = env.COOKIE_SECURE ?? isProd;
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    domain: env.COOKIE_DOMAIN,
    path: '/'
  };
}

