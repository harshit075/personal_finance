import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { prisma } from '../../db.js';
import { parseDateOnly, monthStart } from '../../utils/dates.js';
import { badRequest, forbidden } from '../../utils/httpErrors.js';
import { requireAuth } from '../auth/auth.middleware.js';

export const expensesRouter = Router();

const amountSchema = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === 'number' ? v.toFixed(2) : v))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Invalid amount');

const categorySchema = z.enum([
  'Food',
  'Rent',
  'Travel',
  'Entertainment',
  'Investment',
  'BillsAndClothes'
]);

expensesRouter.get(
  '/',
  requireAuth,
  validateQuery(
    z
      .object({
        from: z.string().optional(),
        to: z.string().optional(),
        month: z.string().optional(), // YYYY-MM convenience
        category: categorySchema.optional()
      })
      .strict()
  ),
  async (req, res) => {
    const where: any = { userId: req.auth!.id };
    if (req.query.category) where.category = req.query.category;

    if (req.query.month) {
      const start = monthStart(String(req.query.month));
      const end = new Date(start);
      end.setUTCMonth(end.getUTCMonth() + 1);
      where.date = { gte: start, lt: end };
    } else if (req.query.from || req.query.to) {
      where.date = {};
      if (req.query.from) where.date.gte = parseDateOnly(String(req.query.from));
      if (req.query.to) where.date.lte = parseDateOnly(String(req.query.to));
    }

    const items = await prisma.expense.findMany({ where, orderBy: { date: 'desc' } });
    res.json({
      items: items.map((e) => ({
        id: e.id,
        category: e.category,
        amount: e.amount.toString(),
        description: e.description ?? '',
        date: e.date.toISOString().slice(0, 10)
      }))
    });
  }
);

expensesRouter.post(
  '/',
  requireAuth,
  validateBody(
    z
      .object({
        category: categorySchema,
        amount: amountSchema,
        description: z.string().max(280).optional(),
        date: z.string()
      })
      .strict()
  ),
  async (req, res) => {
    const date = parseDateOnly(req.body.date);
    const created = await prisma.expense.create({
      data: {
        userId: req.auth!.id,
        category: req.body.category,
        amount: req.body.amount,
        description: req.body.description,
        date
      }
    });
    res.status(201).json({ id: created.id });
  }
);

expensesRouter.put(
  '/:id',
  requireAuth,
  validateBody(
    z
      .object({
        category: categorySchema.optional(),
        amount: amountSchema.optional(),
        description: z.string().max(280).optional(),
        date: z.string().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const existing = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!existing) throw badRequest('Not found');
    if (existing.userId !== req.auth!.id) throw forbidden();

    const updated = await prisma.expense.update({
      where: { id: req.params.id },
      data: {
        category: req.body.category,
        amount: req.body.amount,
        description: req.body.description,
        date: req.body.date ? parseDateOnly(req.body.date) : undefined
      }
    });
    res.json({ id: updated.id });
  }
);

expensesRouter.delete('/:id', requireAuth, async (req, res) => {
  const existing = await prisma.expense.findUnique({ where: { id: req.params.id } });
  if (!existing) throw badRequest('Not found');
  if (existing.userId !== req.auth!.id) throw forbidden();
  await prisma.expense.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

