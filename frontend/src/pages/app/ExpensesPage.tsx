import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';

type Category =
  | 'Food'
  | 'Rent'
  | 'Travel'
  | 'Entertainment'
  | 'Investment'
  | 'BillsAndClothes';

type ExpenseItem = { id: string; category: Category; amount: string; description: string; date: string };

const categories: Category[] = ['Food', 'Rent', 'Travel', 'Entertainment', 'Investment', 'BillsAndClothes'];

export function ExpensesPage() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [category, setCategory] = useState<Category | ''>('');

  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<Category>('Food');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editingId, setEditingId] = useState<string | null>(null);

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (month) p.set('month', month);
    if (category) p.set('category', category);
    return p.toString();
  }, [month, category]);

  const list = useQuery({
    queryKey: ['expenses', qs],
    queryFn: () => apiFetch<{ items: ExpenseItem[] }>(`/api/expenses?${qs}`)
  });

  const create = useMutation({
    mutationFn: (body: { category: Category; amount: string; description?: string; date: string }) =>
      apiFetch<{ id: string }>('/api/expenses', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['expenses'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const update = useMutation({
    mutationFn: (input: { id: string; body: { category: Category; amount: string; description?: string; date: string } }) =>
      apiFetch<{ id: string }>(`/api/expenses/${input.id}`, { method: 'PUT', body: JSON.stringify(input.body) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['expenses'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const del = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: true }>(`/api/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['expenses'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const total = useMemo(() => {
    const items = list.data?.items ?? [];
    return items.reduce((acc, i) => acc + Number(i.amount), 0).toFixed(2);
  }, [list.data?.items]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (editingId) {
      await update.mutateAsync({
        id: editingId,
        body: { category: cat, amount, description: desc || undefined, date }
      });
      setEditingId(null);
    } else {
      await create.mutateAsync({ category: cat, amount, description: desc || undefined, date });
    }
    setAmount('');
    setDesc('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Expenses</div>
          <div className="text-sm text-slate-400 mt-1">Track expenses by category.</div>
        </div>
        <div className="text-sm text-slate-300">
          Total: <span className="font-semibold text-slate-50">₹{total}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Field label="Month">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            >
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end justify-end">
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setMonth(new Date().toISOString().slice(0, 7));
              }}
              className="text-xs px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-medium">{editingId ? 'Edit expense' : 'Add expense'}</div>
          {editingId ? (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setAmount('');
                setDesc('');
                setCat('Food');
                setDate(new Date().toISOString().slice(0, 10));
              }}
              className="text-xs px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200"
            >
              Cancel
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-3">
          <Field label="Amount (₹)">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="1200"
              required
            />
          </Field>
          <Field label="Category">
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as any)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Description">
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="Optional"
            />
          </Field>
          <Field label="Date">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
          <div className="flex items-end justify-end">
            <button
              disabled={create.isPending || update.isPending}
              className="text-xs px-3 py-2 rounded-md bg-slate-200 text-slate-950 hover:bg-white disabled:opacity-60"
              type="submit"
            >
              {editingId ? (update.isPending ? 'Saving…' : 'Save') : create.isPending ? 'Adding…' : 'Add'}
            </button>
          </div>
        </div>
        {create.error || update.error ? (
          <div className="mt-3 text-sm text-red-300">
            {((create.error ?? update.error) as any)?.message ?? 'Failed'}
          </div>
        ) : null}
      </form>

      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Transactions</div>
        <div className="mt-3 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="text-slate-400 text-xs">
              <tr>
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Category</th>
                <th className="text-left py-2">Description</th>
                <th className="text-right py-2">Amount</th>
                <th className="text-right py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {(list.data?.items ?? []).map((e) => (
                <tr key={e.id}>
                  <td className="py-2 text-slate-300">{e.date}</td>
                  <td className="py-2">{e.category}</td>
                  <td className="py-2 text-slate-400">{e.description}</td>
                  <td className="py-2 text-right font-medium">₹{e.amount}</td>
                  <td className="py-2 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(e.id);
                          setAmount(e.amount);
                          setDesc(e.description);
                          setCat(e.category);
                          setDate(e.date);
                        }}
                        className="text-xs px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() => del.mutate(e.id)}
                        className="text-xs px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.isLoading ? (
                <tr>
                  <td className="py-3 text-slate-400" colSpan={5}>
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

