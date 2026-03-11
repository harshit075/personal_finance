import { Router } from 'express';
import { prisma } from '../../db.js';
import { normalizeRole } from '../../utils/roles.js';
import { verifyAccessToken } from '../auth/auth.tokens.js';

export const usersRouter = Router();

usersRouter.get('/me', async (req, res) => {
  const token = req.cookies?.access_token;
  if (!token) return res.json({ user: null });
  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return res.json({ user: null });
    return res.json({ user: { id: user.id, name: user.name, email: user.email, role: normalizeRole(user.role) } });
  } catch {
    return res.json({ user: null });
  }
});

