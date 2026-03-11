import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';

type Goal = { id: string; goalName: string; targetAmount: string; savedAmount: string; deadline: string | null };

export function GoalsPage() {
  const qc = useQueryClient();
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  const list = useQuery({
    queryKey: ['goals'],
    queryFn: () => apiFetch<{ items: Goal[] }>('/api/goals')
  });

  const create = useMutation({
    mutationFn: (body: any) => apiFetch<{ id: string }>('/api/goals', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => qc.invalidateQueries({ queryKey: ['goals'] })
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await create.mutateAsync({
      goalName,
      targetAmount,
      savedAmount: savedAmount || undefined,
      deadline: deadline || undefined
    });
    setGoalName('');
    setTargetAmount('');
    setSavedAmount('');
    setDeadline('');
  }

  const totals = useMemo(() => {
    const items = list.data?.items ?? [];
    const target = items.reduce((a, g) => a + Number(g.targetAmount), 0);
    const saved = items.reduce((a, g) => a + Number(g.savedAmount), 0);
    return { target, saved };
  }, [list.data?.items]);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Goals</div>
          <div className="text-sm text-slate-400 mt-1">Track progress toward your financial milestones.</div>
        </div>
        <div className="text-sm text-slate-300">
          Saved ₹{totals.saved.toFixed(2)} / ₹{totals.target.toFixed(2)}
        </div>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Create goal</div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-3">
          <Field label="Goal name">
            <input
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="Emergency fund / Bike / First ₹1 crore"
              required
            />
          </Field>
          <Field label="Target (₹)">
            <input
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
          <Field label="Saved (₹)">
            <input
              value={savedAmount}
              onChange={(e) => setSavedAmount(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="Optional"
            />
          </Field>
          <Field label="Deadline">
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            disabled={create.isPending}
            className="text-xs px-3 py-2 rounded-md bg-slate-200 text-slate-950 hover:bg-white disabled:opacity-60"
            type="submit"
          >
            {create.isPending ? 'Creating…' : 'Create'}
          </button>
        </div>
        {create.error ? (
          <div className="mt-3 text-sm text-red-300">{(create.error as any)?.message ?? 'Failed'}</div>
        ) : null}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(list.data?.items ?? []).map((g) => (
          <GoalCard key={g.id} g={g} />
        ))}
      </div>
    </div>
  );
}

function GoalCard({ g }: { g: Goal }) {
  const target = Number(g.targetAmount);
  const saved = Number(g.savedAmount);
  const pct = target ? Math.min(100, (saved / target) * 100) : 0;
  return (
    <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">{g.goalName}</div>
          <div className="text-xs text-slate-400 mt-1">
            Target ₹{g.targetAmount} • Saved ₹{g.savedAmount}
            {g.deadline ? ` • Deadline ${g.deadline}` : ''}
          </div>
        </div>
        <div className="text-sm font-semibold">{pct.toFixed(0)}%</div>
      </div>
      <div className="mt-4 h-2 rounded-full bg-slate-900 overflow-hidden">
        <div className="h-2 bg-emerald-300" style={{ width: `${pct}%` }} />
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

