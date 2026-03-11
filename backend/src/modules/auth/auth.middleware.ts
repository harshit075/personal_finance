import type { RequestHandler } from 'express';
import { prisma } from '../../db.js';
import { unauthorized, forbidden } from '../../utils/httpErrors.js';
import { normalizeRole } from '../../utils/roles.js';
import { verifyAccessToken } from './auth.tokens.js';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.access_token;
  if (!token) return next(unauthorized());
  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return next(unauthorized());
    req.auth = { id: user.id, name: user.name, email: user.email, role: normalizeRole(user.role) };
    return next();
  } catch {
    return next(unauthorized());
  }
};

export function requireRole(role: 'admin' | 'user'): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) return next(unauthorized());
    if (req.auth.role !== role) return next(forbidden());
    next();
  };
}

