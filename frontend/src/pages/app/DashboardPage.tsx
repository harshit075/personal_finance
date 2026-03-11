import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type Summary = { month: string; income: string; expenses: string; netSavings: string; budgetLimit: string | null; budgetUsed: string; overBudget: boolean };
type SparkPoint = { month: string; netWorth: number };

export function DashboardPage() {
  const month = new Date().toISOString().slice(0, 7); // YYYY-MM
  const summary = useQuery({
    queryKey: ['dashboard', 'summary', month],
    queryFn: () => apiFetch<{ summary: Summary }>(`/api/dashboard/summary?month=${month}`)
  });
  const netWorth = useQuery({
    queryKey: ['analytics', 'netWorth', '6m'],
    queryFn: () => apiFetch<{ points: SparkPoint[] }>(`/api/analytics/net-worth?months=6`)
  });

  const s = summary.data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Dashboard</h2>
          <p className="text-sm text-slate-400">Monthly overview and quick insights.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Kpi title="Income" value={s ? `₹${s.income}` : '—'} />
        <Kpi title="Expenses" value={s ? `₹${s.expenses}` : '—'} />
        <Kpi title="Net savings" value={s ? `₹${s.netSavings}` : '—'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-slate-900 bg-slate-950 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Net worth (last 6 months)</div>
              <div className="text-xs text-slate-400 mt-1">Based on investments + cashflow.</div>
            </div>
          </div>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={netWorth.data?.points ?? []}>
                <defs>
                  <linearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e2e8f0" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#e2e8f0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="netWorth" stroke="#e2e8f0" fill="url(#nw)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
          <div className="text-sm font-medium">Budget</div>
          <div className="text-xs text-slate-400 mt-1">
            {s?.budgetLimit ? `Limit ₹${s.budgetLimit}` : 'No budget set for this month.'}
          </div>
          <div className="mt-4">
            <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
              <div
                className={`h-2 ${s?.overBudget ? 'bg-red-400' : 'bg-emerald-300'}`}
                style={{
                  width: s?.budgetLimit
                    ? `${Math.min(100, (Number(s.budgetUsed) / Number(s.budgetLimit)) * 100)}%`
                    : '0%'
                }}
              />
            </div>
            <div className="mt-2 text-xs text-slate-400">
              {s?.budgetLimit ? `Used ₹${s.budgetUsed}` : '—'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
      <div className="text-xs uppercase tracking-wide text-slate-400">{title}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </div>
  );
}

