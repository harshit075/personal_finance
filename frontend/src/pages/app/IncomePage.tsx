import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';

type IncomeItem = {
  id: string;
  amount: string;
  source: string;
  incomeType: 'salary' | 'freelance' | 'passive' | 'other';
  date: string;
};

export function IncomePage() {
  const qc = useQueryClient();
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [incomeType, setIncomeType] = useState<IncomeItem['incomeType']>('salary');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const list = useQuery({
    queryKey: ['income'],
    queryFn: () => apiFetch<{ items: IncomeItem[] }>('/api/income')
  });

  const create = useMutation({
    mutationFn: (body: { amount: string; source: string; incomeType: IncomeItem['incomeType']; date: string }) =>
      apiFetch<{ id: string }>('/api/income', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['income'] });
    }
  });

  const total = useMemo(() => {
    const items = list.data?.items ?? [];
    return items.reduce((acc, i) => acc + Number(i.amount), 0).toFixed(2);
  }, [list.data?.items]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await create.mutateAsync({ amount, source, incomeType, date });
    setAmount('');
    setSource('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Income</div>
          <div className="text-sm text-slate-400 mt-1">Track salary, freelance, passive income.</div>
        </div>
        <div className="text-sm text-slate-300">
          Total: <span className="font-semibold text-slate-50">₹{total}</span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Field label="Amount (₹)">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="50000"
              required
            />
          </Field>
          <Field label="Source">
            <input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="Company / Client / Dividends"
              required
            />
          </Field>
          <Field label="Type">
            <select
              value={incomeType}
              onChange={(e) => setIncomeType(e.target.value as any)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            >
              <option value="salary">Salary</option>
              <option value="freelance">Freelance</option>
              <option value="passive">Passive</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Date">
            <input
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              type="date"
              required
            />
          </Field>
        </div>

        {create.error ? (
          <div className="mt-3 text-sm text-red-300">{(create.error as any)?.message ?? 'Failed'}</div>
        ) : null}

        <div className="mt-4 flex justify-end">
          <button
            disabled={create.isPending}
            className="text-xs px-3 py-2 rounded-md bg-slate-200 text-slate-950 hover:bg-white disabled:opacity-60"
            type="submit"
          >
            {create.isPending ? 'Adding…' : 'Add income'}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">History</div>
        <div className="mt-3 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="text-slate-400 text-xs">
              <tr>
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Source</th>
                <th className="text-left py-2">Type</th>
                <th className="text-right py-2">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {(list.data?.items ?? []).map((i) => (
                <tr key={i.id}>
                  <td className="py-2 text-slate-300">{i.date}</td>
                  <td className="py-2">{i.source}</td>
                  <td className="py-2 text-slate-400">{i.incomeType}</td>
                  <td className="py-2 text-right font-medium">₹{i.amount}</td>
                </tr>
              ))}
              {list.isLoading ? (
                <tr>
                  <td className="py-3 text-slate-400" colSpan={4}>
                    Loading…
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return (
    <label className="block">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      {children}
    </label>
  );
}

