import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { logout } from '../../lib/auth';

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard' },
  { to: '/app/income', label: 'Income' },
  { to: '/app/expenses', label: 'Expenses' },
  { to: '/app/budgets', label: 'Budgets' },
  { to: '/app/investments', label: 'Investments' },
  { to: '/app/goals', label: 'Goals' },
  { to: '/app/analytics', label: 'Analytics' },
  { to: '/app/settings', label: 'Settings' }
];

function cn(active: boolean) {
  return active
    ? 'bg-slate-800 text-white'
    : 'text-slate-300 hover:bg-slate-900 hover:text-white';
}

export function AppLayout() {
  const qc = useQueryClient();

  async function onLogout() {
    await logout();
    await qc.invalidateQueries({ queryKey: ['me'] });
    window.location.href = '/login';
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="flex">
        <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-900 min-h-screen">
          <div className="px-5 py-4 border-b border-slate-900">
            <Link to="/app/dashboard" className="font-semibold tracking-tight">
              Finance App
            </Link>
          </div>
          <nav className="p-3 space-y-1">
            {navItems.map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-sm ${cn(isActive)}`
                }
              >
                {i.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          <header className="flex items-center justify-between px-4 md:px-8 py-4 border-b border-slate-900">
            <div className="md:hidden font-semibold">Finance App</div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  document.documentElement.classList.toggle('dark');
                }}
                className="text-xs px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200"
              >
                Toggle theme
              </button>
              <button
                onClick={onLogout}
                className="text-xs px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200"
              >
                Logout
              </button>
            </div>
          </header>
          <div className="px-4 md:px-8 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

