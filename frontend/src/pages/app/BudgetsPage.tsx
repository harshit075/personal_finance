import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';

type Budget = { month: string; limitAmount: string };
type ExpenseItem = { amount: string };

export function BudgetsPage() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [limitAmount, setLimitAmount] = useState('');

  const budget = useQuery({
    queryKey: ['budget', month],
    queryFn: () => apiFetch<{ budget: Budget | null }>(`/api/budgets?month=${month}`)
  });

  const expenses = useQuery({
    queryKey: ['expenses', 'month', month],
    queryFn: () => apiFetch<{ items: ExpenseItem[] }>(`/api/expenses?month=${month}`)
  });

  const used = useMemo(() => {
    return (expenses.data?.items ?? []).reduce((acc, e) => acc + Number(e.amount), 0);
  }, [expenses.data?.items]);

  const save = useMutation({
    mutationFn: (body: { limitAmount: string }) =>
      apiFetch<{ budget: Budget }>(`/api/budgets/${month}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['budget'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await save.mutateAsync({ limitAmount });
    setLimitAmount('');
  }

  const currentLimit = Number(budget.data?.budget?.limitAmount ?? 0);
  const pct = currentLimit ? Math.min(100, (used / currentLimit) * 100) : 0;
  const over = currentLimit ? used > currentLimit : false;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Budgets</div>
          <div className="text-sm text-slate-400 mt-1">Set a monthly budget and track progress.</div>
        </div>
        <div className="text-sm text-slate-300">
          Month{' '}
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="ml-2 rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Current month</div>
        <div className="mt-2 text-sm text-slate-400">
          Limit: {budget.data?.budget ? `₹${budget.data.budget.limitAmount}` : 'Not set'} • Used: ₹{used.toFixed(2)}
        </div>
        <div className="mt-4">
          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
            <div className={`h-2 ${over ? 'bg-red-400' : 'bg-emerald-300'}`} style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 text-xs text-slate-400">{pct.toFixed(0)}%</div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Set / update budget</div>
        <div className="mt-3 flex flex-col md:flex-row gap-3 md:items-end">
          <label className="block flex-1">
            <div className="text-xs text-slate-400 mb-1">Limit (₹)</div>
            <input
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="20000"
              required
            />
          </label>
          <button
            disabled={save.isPending}
            className="text-xs px-3 py-2 rounded-md bg-slate-200 text-slate-950 hover:bg-white disabled:opacity-60"
            type="submit"
          >
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
        {save.error ? (
          <div className="mt-3 text-sm text-red-300">{(save.error as any)?.message ?? 'Failed'}</div>
        ) : null}
      </form>
    </div>
  );
}

