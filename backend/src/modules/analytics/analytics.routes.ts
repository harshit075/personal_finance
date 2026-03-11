import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { validateQuery } from '../../middleware/validate.js';
import { requireAuth } from '../auth/auth.middleware.js';
import { lastMonths } from '../../utils/periods.js';
import { parseDateOnly } from '../../utils/dates.js';

export const analyticsRouter = Router();

analyticsRouter.get(
  '/expense-breakdown',
  requireAuth,
  validateQuery(
    z
      .object({
        from: z.string().optional(),
        to: z.string().optional(),
        months: z.coerce.number().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const range = dateRange(req.query.from, req.query.to, req.query.months);
    const grouped = await prisma.expense.groupBy({
      by: ['category'],
      where: { userId: req.auth!.id, date: { gte: range.start, lt: range.end } },
      _sum: { amount: true }
    });
    res.json({
      items: grouped
        .map((g) => ({ category: g.category, amount: g._sum.amount?.toString() ?? '0.00' }))
        .sort((a, b) => Number(b.amount) - Number(a.amount))
    });
  }
);

analyticsRouter.get(
  '/income-distribution',
  requireAuth,
  validateQuery(
    z
      .object({
        from: z.string().optional(),
        to: z.string().optional(),
        months: z.coerce.number().optional()
      })
      .strict()
  ),
  async (req, res) => {
    const range = dateRange(req.query.from, req.query.to, req.query.months);
    const grouped = await prisma.income.groupBy({
      by: ['incomeType'],
      where: { userId: req.auth!.id, date: { gte: range.start, lt: range.end } },
      _sum: { amount: true }
    });
    res.json({
      items: grouped
        .map((g) => ({ incomeType: g.incomeType, amount: g._sum.amount?.toString() ?? '0.00' }))
        .sort((a, b) => Number(b.amount) - Number(a.amount))
    });
  }
);

analyticsRouter.get(
  '/savings-vs-spending',
  requireAuth,
  validateQuery(z.object({ months: z.coerce.number().default(6) }).strict()),
  async (req, res) => {
    const monthsCount = Number((req.query as any).months);
    const months = lastMonths(Math.max(1, Math.min(24, monthsCount)));
    const points = await Promise.all(
      months.map(async (m) => {
        const [incomeAgg, expenseAgg] = await Promise.all([
          prisma.income.aggregate({
            where: { userId: req.auth!.id, date: { gte: m.start, lt: m.end } },
            _sum: { amount: true }
          }),
          prisma.expense.aggregate({
            where: { userId: req.auth!.id, date: { gte: m.start, lt: m.end } },
            _sum: { amount: true }
          })
        ]);
        const income = Number(incomeAgg._sum.amount?.toString() ?? 0);
        const expenses = Number(expenseAgg._sum.amount?.toString() ?? 0);
        return { month: m.label, income, expenses, savings: income - expenses };
      })
    );
    res.json({ points });
  }
);

analyticsRouter.get(
  '/net-worth',
  requireAuth,
  validateQuery(z.object({ months: z.coerce.number().default(6) }).strict()),
  async (req, res) => {
    const monthsCount = Number((req.query as any).months);
    const months = lastMonths(Math.max(1, Math.min(60, monthsCount)));
    const inv = await prisma.investment.findMany({ where: { userId: req.auth!.id } });
    const investmentsValue = inv.reduce(
      (acc, i) => acc + Number(i.currentPrice.toString()) * Number(i.quantity.toString()),
      0
    );

    let cumulative = 0;
    const points = [];
    for (const m of months) {
      const [incomeAgg, expenseAgg] = await Promise.all([
        prisma.income.aggregate({
          where: { userId: req.auth!.id, date: { gte: m.start, lt: m.end } },
          _sum: { amount: true }
        }),
        prisma.expense.aggregate({
          where: { userId: req.auth!.id, date: { gte: m.start, lt: m.end } },
          _sum: { amount: true }
        })
      ]);
      const income = Number(incomeAgg._sum.amount?.toString() ?? 0);
      const expenses = Number(expenseAgg._sum.amount?.toString() ?? 0);
      cumulative += income - expenses;
      points.push({ month: m.label, netWorth: Math.round((cumulative + investmentsValue) * 100) / 100 });
    }

    res.json({ points });
  }
);

function dateRange(from?: unknown, to?: unknown, months?: unknown) {
  if (from || to) {
    const start = from ? parseDateOnly(String(from)) : new Date('1970-01-01T00:00:00.000Z');
    const end = to ? parseDateOnly(String(to)) : new Date('2999-01-01T00:00:00.000Z');
    return { start, end };
  }
  const m = Math.max(1, Math.min(24, Number(months ?? 6)));
  const monthsList = lastMonths(m);
  return { start: monthsList[0].start, end: monthsList[monthsList.length - 1].end };
}

