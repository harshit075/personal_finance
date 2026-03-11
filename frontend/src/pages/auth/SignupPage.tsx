import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup } from '../../lib/auth';

export function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signup(name.trim(), email.trim(), password);
      nav('/login');
    } catch (err: any) {
      setError(err?.message ?? 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-slate-950 text-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-900 bg-slate-950 p-6">
        <h1 className="text-xl font-semibold tracking-tight">Create account</h1>
        <p className="text-sm text-slate-400 mt-1">
          Start tracking income, expenses, and goals.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block">
            <div className="text-xs text-slate-400 mb-1">Name</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-700"
              type="text"
              required
            />
          </label>
          <label className="block">
            <div className="text-xs text-slate-400 mb-1">Email</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-700"
              type="email"
              required
            />
          </label>
          <label className="block">
            <div className="text-xs text-slate-400 mb-1">Password</div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md bg-slate-900/50 border border-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-700"
              type="password"
              required
              minLength={8}
            />
          </label>

          {error ? (
            <div className="text-sm text-red-300 bg-red-950/40 border border-red-900 rounded-md px-3 py-2">
              {error}
            </div>
          ) : null}

          <button
            disabled={loading}
            className="w-full rounded-md bg-slate-200 text-slate-950 py-2 text-sm font-medium hover:bg-white disabled:opacity-60"
            type="submit"
          >
            {loading ? 'Creating…' : 'Sign up'}
          </button>
        </form>

        <div className="mt-4 text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-slate-200 hover:underline">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}

