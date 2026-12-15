import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronRight, Menu, Moon, Sun } from 'lucide-react';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { useAdminAuth } from '@/hooks/useAdminAuth';

interface AdminTopBarProps {
  pageTitle: string;
  onOpenDrawer: () => void;
}

export function AdminTopBar({ pageTitle, onOpenDrawer }: AdminTopBarProps) {
  const { admin } = useAdminAuth();
  const location = useLocation();
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('bist_admin_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      localStorage.setItem('bist_admin_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('bist_admin_theme', 'light');
    }
  }, [dark]);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/92 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open admin navigation"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Enterprise Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
          <Link
            to="/dashboard"
            className="hidden sm:inline font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            BIST Governance
          </Link>
          <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span className="truncate font-semibold text-[var(--text-primary)]">
            {pageTitle || location.pathname.replace('/', '') || 'Dashboard'}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <AdminStatusBadge />

        <Link
          to="/notifications"
          aria-label="Admin Notifications"
          title="Notifications"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--text-primary)]"
        >
          <Bell className="h-4 w-4" />
        </Link>

        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={dark ? 'Light Mode' : 'Dark Mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="hidden md:flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
          <div className="h-6 w-6 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center text-xs font-bold">
            {(admin?.fullName?.[0] || 'A').toUpperCase()}
          </div>
          <div className="leading-tight">
            <p className="max-w-[120px] truncate text-xs font-semibold text-[var(--text-primary)]">
              {admin?.fullName || 'Admin'}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              {admin?.isSuperAdmin ? 'Super Admin' : 'Admin'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
