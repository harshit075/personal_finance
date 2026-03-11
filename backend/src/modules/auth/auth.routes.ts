import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/validate.js';
import { authLimiter, login, logout, refresh, register } from './auth.controller.js';

export const authRouter = Router();

authRouter.use(authLimiter);

authRouter.post(
  '/register',
  validateBody(
    z
      .object({
        name: z.string().min(1).max(80),
        email: z.string().email().max(255),
        password: z.string().min(8).max(128)
      })
      .strict()
  ),
  register
);

authRouter.post(
  '/login',
  validateBody(z.object({ email: z.string().email(), password: z.string().min(1) }).strict()),
  login
);

authRouter.post('/logout', logout);

authRouter.post('/refresh', refresh);

