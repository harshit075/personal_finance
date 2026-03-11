import bcrypt from 'bcrypt';
import { prisma } from '../../db.js';
import { env } from '../../env.js';
import { randomToken, sha256 } from '../../utils/crypto.js';
import { badRequest, unauthorized } from '../../utils/httpErrors.js';
import { normalizeRole } from '../../utils/roles.js';
import { signAccessToken, signRefreshToken } from './auth.tokens.js';

export async function registerUser(input: { name: string; email: string; password: string }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw badRequest('Email already in use');

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash, emailVerifiedAt: new Date() }
  });
  return { user };
}

export async function loginWithPassword(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw unauthorized('Invalid credentials');

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw unauthorized('Invalid credentials');

  const refreshJti = randomToken(16);
  const refreshToken = signRefreshToken({ sub: user.id, jti: refreshJti });
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000)
    }
  });

  const accessToken = signAccessToken({ sub: user.id, role: normalizeRole(user.role) });
  return { user, accessToken, refreshToken };
}

