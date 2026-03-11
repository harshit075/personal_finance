import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

export function AnalyticsPage() {
  const [months, setMonths] = useState(6);

  const expenseBreakdown = useQuery({
    queryKey: ['analytics', 'expenseBreakdown', months],
    queryFn: () => apiFetch<{ items: { category: string; amount: string }[] }>(`/api/analytics/expense-breakdown?months=${months}`)
  });
  const incomeDist = useQuery({
    queryKey: ['analytics', 'incomeDist', months],
    queryFn: () => apiFetch<{ items: { incomeType: string; amount: string }[] }>(`/api/analytics/income-distribution?months=${months}`)
  });
  const savingsVs = useQuery({
    queryKey: ['analytics', 'savingsVs', months],
    queryFn: () => apiFetch<{ points: { month: string; income: number; expenses: number; savings: number }[] }>(`/api/analytics/savings-vs-spending?months=${months}`)
  });

  const expensePie = useMemo(() => {
    return (expenseBreakdown.data?.items ?? []).map((i) => ({ name: i.category, value: Number(i.amount) }));
  }, [expenseBreakdown.data?.items]);
  const incomePie = useMemo(() => {
    return (incomeDist.data?.items ?? []).map((i) => ({ name: i.incomeType, value: Number(i.amount) }));
  }, [incomeDist.data?.items]);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Analytics</div>
          <div className="text-sm text-slate-400 mt-1">Insights across spending, savings, and income sources.</div>
        </div>
        <div className="text-sm text-slate-300">
          Range{' '}
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="ml-2 rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
          >
            <option value={3}>Last 3 months</option>
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Expense breakdown">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip />
                <Pie data={expensePie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                  {expensePie.map((_, idx) => (
                    <Cell key={idx} fill={palette[idx % palette.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Income distribution">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip />
                <Pie data={incomePie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                  {incomePie.map((_, idx) => (
                    <Cell key={idx} fill={palette2[idx % palette2.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Savings vs spending">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savingsVs.data?.points ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Legend />
                <Bar dataKey="income" fill="#e2e8f0" />
                <Bar dataKey="expenses" fill="#94a3b8" />
                <Bar dataKey="savings" fill="#34d399" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {(expenseBreakdown.isLoading || incomeDist.isLoading || savingsVs.isLoading) ? (
        <div className="text-sm text-slate-400">Loading charts…</div>
      ) : null}
    </div>
  );
}

function Card({ title, children }: { title: string; children: any }) {
  return (
    <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
      <div className="text-sm font-medium">{title}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

const palette = ['#e2e8f0', '#94a3b8', '#64748b', '#22c55e', '#38bdf8', '#a78bfa'];
const palette2 = ['#e2e8f0', '#38bdf8', '#a78bfa', '#22c55e', '#fbbf24', '#f97316'];

