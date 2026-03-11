import { Router } from 'express';
import { z } from 'zod';
import { validateQuery } from '../../middleware/validate.js';
import { prisma } from '../../db.js';
import { monthStart } from '../../utils/dates.js';
import { requireAuth } from '../auth/auth.middleware.js';

export const dashboardRouter = Router();

dashboardRouter.get(
  '/summary',
  requireAuth,
  validateQuery(z.object({ month: z.string() }).strict()),
  async (req, res) => {
    const monthStr = String(req.query.month);
    const start = monthStart(monthStr);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const [incomeAgg, expenseAgg, budget] = await Promise.all([
      prisma.income.aggregate({
        where: { userId: req.auth!.id, date: { gte: start, lt: end } },
        _sum: { amount: true }
      }),
      prisma.expense.aggregate({
        where: { userId: req.auth!.id, date: { gte: start, lt: end } },
        _sum: { amount: true }
      }),
      prisma.budget.findUnique({
        where: { userId_month: { userId: req.auth!.id, month: start } }
      })
    ]);

    const income = incomeAgg._sum.amount?.toString() ?? '0.00';
    const expenses = expenseAgg._sum.amount?.toString() ?? '0.00';
    const netSavings = (Number(income) - Number(expenses)).toFixed(2);
    const budgetLimit = budget?.limitAmount?.toString() ?? null;
    const budgetUsed = expenses;
    const overBudget = budgetLimit ? Number(budgetUsed) > Number(budgetLimit) : false;

    res.json({
      summary: {
        month: monthStr,
        income,
        expenses,
        netSavings,
        budgetLimit,
        budgetUsed,
        overBudget
      }
    });
  }
);

