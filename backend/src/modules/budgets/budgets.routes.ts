import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { prisma } from '../../db.js';
import { monthStart } from '../../utils/dates.js';
import { requireAuth } from '../auth/auth.middleware.js';

export const budgetsRouter = Router();

const amountSchema = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === 'number' ? v.toFixed(2) : v))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Invalid amount');

budgetsRouter.get(
  '/',
  requireAuth,
  validateQuery(z.object({ month: z.string() }).strict()),
  async (req, res) => {
    const month = monthStart(String(req.query.month));
    const budget = await prisma.budget.findUnique({
      where: { userId_month: { userId: req.auth!.id, month } }
    });
    res.json({
      budget: budget
        ? { month: String(req.query.month), limitAmount: budget.limitAmount.toString() }
        : null
    });
  }
);

budgetsRouter.put(
  '/:month',
  requireAuth,
  validateBody(z.object({ limitAmount: amountSchema }).strict()),
  async (req, res) => {
    const month = monthStart(req.params.month);
    const budget = await prisma.budget.upsert({
      where: { userId_month: { userId: req.auth!.id, month } },
      update: { limitAmount: req.body.limitAmount },
      create: { userId: req.auth!.id, month, limitAmount: req.body.limitAmount }
    });
    res.json({ budget: { month: req.params.month, limitAmount: budget.limitAmount.toString() } });
  }
);

