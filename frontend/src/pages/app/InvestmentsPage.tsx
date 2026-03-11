import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';

type Item = {
  id: string;
  assetType: 'stock' | 'mutual_fund' | 'crypto' | 'other';
  assetName: string;
  symbol: string;
  quantity: string;
  purchasePrice: string;
  currentPrice: string;
  purchaseDate: string | null;
};

export function InvestmentsPage() {
  const qc = useQueryClient();
  const [assetType, setAssetType] = useState<Item['assetType']>('stock');
  const [assetName, setAssetName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');

  const list = useQuery({
    queryKey: ['investments'],
    queryFn: () =>
      apiFetch<{ items: Item[]; summary: { totalCost: string; totalValue: string; profitLoss: string } }>(
        '/api/investments'
      )
  });

  const create = useMutation({
    mutationFn: (body: any) => apiFetch<{ id: string }>('/api/investments', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => qc.invalidateQueries({ queryKey: ['investments'] })
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await create.mutateAsync({
      assetType,
      assetName,
      symbol: symbol || undefined,
      quantity,
      purchasePrice,
      currentPrice
    });
    setAssetName('');
    setSymbol('');
    setQuantity('');
    setPurchasePrice('');
    setCurrentPrice('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Investments</div>
          <div className="text-sm text-slate-400 mt-1">Track holdings and portfolio performance.</div>
        </div>
        <div className="text-sm text-slate-300">
          P/L:{' '}
          <span className="font-semibold text-slate-50">
            ₹{list.data?.summary.profitLoss ?? '—'}
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Add holding</div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mt-3">
          <Field label="Type">
            <select
              value={assetType}
              onChange={(e) => setAssetType(e.target.value as any)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
            >
              <option value="stock">Stock</option>
              <option value="mutual_fund">Mutual fund</option>
              <option value="crypto">Crypto</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Asset name">
            <input
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
          <Field label="Symbol">
            <input
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              placeholder="Optional"
            />
          </Field>
          <Field label="Qty">
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
          <Field label="Buy price">
            <input
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
          <Field label="Current price">
            <input
              value={currentPrice}
              onChange={(e) => setCurrentPrice(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm"
              required
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            disabled={create.isPending}
            className="text-xs px-3 py-2 rounded-md bg-slate-200 text-slate-950 hover:bg-white disabled:opacity-60"
            type="submit"
          >
            {create.isPending ? 'Adding…' : 'Add'}
          </button>
        </div>
        {create.error ? (
          <div className="mt-3 text-sm text-red-300">{(create.error as any)?.message ?? 'Failed'}</div>
        ) : null}
      </form>

      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5">
        <div className="text-sm font-medium">Portfolio</div>
        <div className="mt-2 text-xs text-slate-400">
          Cost ₹{list.data?.summary.totalCost ?? '—'} • Value ₹{list.data?.summary.totalValue ?? '—'}
        </div>
        <div className="mt-3 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="text-slate-400 text-xs">
              <tr>
                <th className="text-left py-2">Asset</th>
                <th className="text-left py-2">Type</th>
                <th className="text-right py-2">Qty</th>
                <th className="text-right py-2">Buy</th>
                <th className="text-right py-2">Current</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {(list.data?.items ?? []).map((i) => (
                <tr key={i.id}>
                  <td className="py-2">{i.assetName}</td>
                  <td className="py-2 text-slate-400">{i.assetType}</td>
                  <td className="py-2 text-right">{i.quantity}</td>
                  <td className="py-2 text-right">₹{i.purchasePrice}</td>
                  <td className="py-2 text-right">₹{i.currentPrice}</td>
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

