import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../db.js';
import { requireAuth } from '../auth/auth.middleware.js';
import { badRequest, forbidden } from '../../utils/httpErrors.js';
import { parseDateOnly } from '../../utils/dates.js';

export const goalsRouter = Router();

const amountSchema = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === 'number' ? v.toFixed(2) : v))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Invalid amount');

goalsRouter.get('/', requireAuth, async (req, res) => {
  const items = await prisma.goal.findMany({
    where: { userId: req.auth!.id },
    orderBy: { createdAt: 'desc' }
  });
  res.json({
    items: items.map((g) => ({
      id: g.id,
      goalName: g.goalName,
      targetAmount: g.targetAmount.toString(),
      savedAmount: g.savedAmount.toString(),
      deadline: g.deadline ? g.deadline.toISOString().slice(0, 10) : null
    }))
  });
});

goalsRouter.post(
  '/',
  requireAuth,
  validateBody(
    z
      .object({
        goalName: z.string().min(1).max(120),
        targetAmount: amountSchema,
        savedAmount: amountSchema.optional(),
        deadline: z.string().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const created = await prisma.goal.create({
      data: {
        userId: req.auth!.id,
        goalName: req.body.goalName,
        targetAmount: req.body.targetAmount,
        savedAmount: req.body.savedAmount ?? '0',
        deadline: req.body.deadline ? parseDateOnly(req.body.deadline) : undefined
      }
    });
    res.status(201).json({ id: created.id });
  }
);

goalsRouter.put(
  '/:id',
  requireAuth,
  validateBody(
    z
      .object({
        goalName: z.string().min(1).max(120).optional(),
        targetAmount: amountSchema.optional(),
        savedAmount: amountSchema.optional(),
        deadline: z.string().optional().nullable()
      })
      .strict()
  ),
  async (req, res) => {
    const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
    if (!existing) throw badRequest('Not found');
    if (existing.userId !== req.auth!.id) throw forbidden();

    const updated = await prisma.goal.update({
      where: { id: req.params.id },
      data: {
        goalName: req.body.goalName,
        targetAmount: req.body.targetAmount,
        savedAmount: req.body.savedAmount,
        deadline:
          req.body.deadline === null
            ? null
            : req.body.deadline
              ? parseDateOnly(req.body.deadline)
              : undefined
      }
    });
    res.json({ id: updated.id });
  }
);

goalsRouter.delete('/:id', requireAuth, async (req, res) => {
  const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
  if (!existing) throw badRequest('Not found');
  if (existing.userId !== req.auth!.id) throw forbidden();
  await prisma.goal.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

