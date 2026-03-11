import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { requireAuth } from '../auth/auth.middleware.js';
import { parseDateOnly } from '../../utils/dates.js';
import { prisma } from '../../db.js';
import { badRequest, forbidden } from '../../utils/httpErrors.js';

export const incomeRouter = Router();

const amountSchema = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === 'number' ? v.toFixed(2) : v))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Invalid amount');

incomeRouter.get(
  '/',
  requireAuth,
  validateQuery(
    z
      .object({
        from: z.string().optional(),
        to: z.string().optional(),
        type: z.enum(['salary', 'freelance', 'passive', 'other']).optional()
      })
      .strict()
  ),
  async (req, res) => {
    const where: any = { userId: req.auth!.id };
    if (req.query.type) where.incomeType = req.query.type;
    if (req.query.from || req.query.to) {
      where.date = {};
      if (req.query.from) where.date.gte = parseDateOnly(String(req.query.from));
      if (req.query.to) where.date.lte = parseDateOnly(String(req.query.to));
    }
    const items = await prisma.income.findMany({ where, orderBy: { date: 'desc' } });
    res.json({
      items: items.map((i) => ({
        id: i.id,
        amount: i.amount.toString(),
        source: i.source,
        incomeType: i.incomeType,
        date: i.date.toISOString().slice(0, 10)
      }))
    });
  }
);

incomeRouter.post(
  '/',
  requireAuth,
  validateBody(
    z
      .object({
        amount: amountSchema,
        source: z.string().min(1).max(120),
        incomeType: z.enum(['salary', 'freelance', 'passive', 'other']).default('other'),
        date: z.string()
      })
      .strict()
  ),
  async (req, res) => {
    const date = parseDateOnly(req.body.date);
    const created = await prisma.income.create({
      data: {
        userId: req.auth!.id,
        amount: req.body.amount,
        source: req.body.source,
        incomeType: req.body.incomeType,
        date
      }
    });
    res.status(201).json({ id: created.id });
  }
);

incomeRouter.put(
  '/:id',
  requireAuth,
  validateBody(
    z
      .object({
        amount: amountSchema.optional(),
        source: z.string().min(1).max(120).optional(),
        incomeType: z.enum(['salary', 'freelance', 'passive', 'other']).optional(),
        date: z.string().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const existing = await prisma.income.findUnique({ where: { id: req.params.id } });
    if (!existing) throw badRequest('Not found');
    if (existing.userId !== req.auth!.id) throw forbidden();
    const updated = await prisma.income.update({
      where: { id: req.params.id },
      data: {
        amount: req.body.amount,
        source: req.body.source,
        incomeType: req.body.incomeType,
        date: req.body.date ? parseDateOnly(req.body.date) : undefined
      }
    });
    res.json({ id: updated.id });
  }
);

incomeRouter.delete('/:id', requireAuth, async (req, res) => {
  const existing = await prisma.income.findUnique({ where: { id: req.params.id } });
  if (!existing) throw badRequest('Not found');
  if (existing.userId !== req.auth!.id) throw forbidden();
  await prisma.income.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

