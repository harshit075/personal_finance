import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../db.js';
import { requireAuth } from '../auth/auth.middleware.js';
import { badRequest, forbidden } from '../../utils/httpErrors.js';
import { parseDateOnly } from '../../utils/dates.js';

export const investmentsRouter = Router();

const decimalSchema = (dp: number) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (typeof v === 'number' ? v.toFixed(dp) : v))
    .refine((v) => /^\d+(\.\d+)?$/.test(v), 'Invalid decimal');

const assetTypeSchema = z.enum(['stock', 'mutual_fund', 'crypto', 'other']);

investmentsRouter.get('/', requireAuth, async (req, res) => {
  const items = await prisma.investment.findMany({
    where: { userId: req.auth!.id },
    orderBy: { createdAt: 'desc' }
  });
  const summary = items.reduce(
    (acc, i) => {
      const cost = Number(i.purchasePrice.toString()) * Number(i.quantity.toString());
      const value = Number(i.currentPrice.toString()) * Number(i.quantity.toString());
      acc.cost += cost;
      acc.value += value;
      return acc;
    },
    { cost: 0, value: 0 }
  );
  res.json({
    items: items.map((i) => ({
      id: i.id,
      assetType: i.assetType,
      assetName: i.assetName,
      symbol: i.symbol ?? '',
      quantity: i.quantity.toString(),
      purchasePrice: i.purchasePrice.toString(),
      currentPrice: i.currentPrice.toString(),
      purchaseDate: i.purchaseDate ? i.purchaseDate.toISOString().slice(0, 10) : null
    })),
    summary: {
      totalCost: summary.cost.toFixed(2),
      totalValue: summary.value.toFixed(2),
      profitLoss: (summary.value - summary.cost).toFixed(2)
    }
  });
});

investmentsRouter.post(
  '/',
  requireAuth,
  validateBody(
    z
      .object({
        assetType: assetTypeSchema.default('other'),
        assetName: z.string().min(1).max(120),
        symbol: z.string().max(20).optional(),
        quantity: decimalSchema(8),
        purchasePrice: decimalSchema(4),
        currentPrice: decimalSchema(4),
        purchaseDate: z.string().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const created = await prisma.investment.create({
      data: {
        userId: req.auth!.id,
        assetType: req.body.assetType,
        assetName: req.body.assetName,
        symbol: req.body.symbol,
        quantity: req.body.quantity,
        purchasePrice: req.body.purchasePrice,
        currentPrice: req.body.currentPrice,
        purchaseDate: req.body.purchaseDate ? parseDateOnly(req.body.purchaseDate) : undefined
      }
    });
    res.status(201).json({ id: created.id });
  }
);

investmentsRouter.put(
  '/:id',
  requireAuth,
  validateBody(
    z
      .object({
        assetType: assetTypeSchema.optional(),
        assetName: z.string().min(1).max(120).optional(),
        symbol: z.string().max(20).optional(),
        quantity: decimalSchema(8).optional(),
        purchasePrice: decimalSchema(4).optional(),
        currentPrice: decimalSchema(4).optional(),
        purchaseDate: z.string().optional().nullable()
      })
      .strict()
  ),
  async (req, res) => {
    const existing = await prisma.investment.findUnique({ where: { id: req.params.id } });
    if (!existing) throw badRequest('Not found');
    if (existing.userId !== req.auth!.id) throw forbidden();

    const updated = await prisma.investment.update({
      where: { id: req.params.id },
      data: {
        assetType: req.body.assetType,
        assetName: req.body.assetName,
        symbol: req.body.symbol,
        quantity: req.body.quantity,
        purchasePrice: req.body.purchasePrice,
        currentPrice: req.body.currentPrice,
        purchaseDate:
          req.body.purchaseDate === null
            ? null
            : req.body.purchaseDate
              ? parseDateOnly(req.body.purchaseDate)
              : undefined
      }
    });
    res.json({ id: updated.id });
  }
);

investmentsRouter.delete('/:id', requireAuth, async (req, res) => {
  const existing = await prisma.investment.findUnique({ where: { id: req.params.id } });
  if (!existing) throw badRequest('Not found');
  if (existing.userId !== req.auth!.id) throw forbidden();
  await prisma.investment.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

