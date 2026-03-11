import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../../db.js';
import { env } from '../../env.js';
import { sha256 } from '../../utils/crypto.js';
import { unauthorized } from '../../utils/httpErrors.js';
import { normalizeRole } from '../../utils/roles.js';
import { randomToken } from '../../utils/crypto.js';
import { cookieOptions, verifyRefreshToken, signAccessToken, signRefreshToken } from './auth.tokens.js';
import { loginWithPassword, registerUser } from './auth.service.js';

export const authLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});

export const register: RequestHandler = async (req, res, next) => {
  try {
    const { user } = await registerUser(req.body);
    res.status(201).json({
      user: pickUser(user),
      verificationRequired: false
    });
  } catch (e) {
    next(e);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await loginWithPassword(req.body);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ user: pickUser(user) });
  } catch (e) {
    next(e);
  }
};

export const logout: RequestHandler = async (req, res, next) => {
  try {
    const refresh = req.cookies?.refresh_token;
    if (refresh) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: sha256(refresh), revokedAt: null },
        data: { revokedAt: new Date() }
      });
    }
    clearAuthCookies(res);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};

export const refresh: RequestHandler = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) throw unauthorized();

    const decoded = verifyRefreshToken(refreshToken);
    const existing = await prisma.refreshToken.findFirst({
      where: { userId: decoded.sub, tokenHash: sha256(refreshToken) }
    });
    if (!existing) throw unauthorized();
    if (existing.revokedAt) throw unauthorized();
    if (existing.expiresAt.getTime() < Date.now()) throw unauthorized();

    await prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });

    const newRefresh = signRefreshToken({ sub: decoded.sub, jti: randomToken(16) });
    await prisma.refreshToken.create({
      data: {
        userId: decoded.sub,
        tokenHash: sha256(newRefresh),
        expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000)
      }
    });

    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user) throw unauthorized();

    const newAccess = signAccessToken({ sub: user.id, role: normalizeRole(user.role) });
    setAuthCookies(res, newAccess, newRefresh);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};

export const resendVerification: RequestHandler = async (req, res, next) => {
  try {
    res.json({ ok: true, note: 'Email verification is disabled.' });
  } catch (e) {
    next(e);
  }
};

function pickUser(user: any) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function setAuthCookies(res: any, accessToken: string, refreshToken: string) {
  const opts = cookieOptions();
  res.cookie('access_token', accessToken, { ...opts, maxAge: env.JWT_ACCESS_TTL_SECONDS * 1000 });
  res.cookie('refresh_token', refreshToken, { ...opts, maxAge: env.JWT_REFRESH_TTL_SECONDS * 1000 });
}

function clearAuthCookies(res: any) {
  const opts = cookieOptions();
  res.clearCookie('access_token', opts);
  res.clearCookie('refresh_token', opts);
}

// Email verification intentionally disabled.

