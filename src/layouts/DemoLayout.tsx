import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, LogOut, Menu, RotateCcw, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useDemo } from '@/hooks/useDemo';
import type { ShellNavItem } from '@/layouts/DashboardShell';
import { cn } from '@/utils/cn';

interface DemoLayoutProps {
  roleLabel: 'Student Demo' | 'Faculty Demo';
  userName: string;
  userMeta: string;
  navItems: ShellNavItem[];
}

export function DemoLayout({ roleLabel, userName, userMeta, navItems }: DemoLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { resetDemoSession } = useDemo();
  const navigate = useNavigate();
  const location = useLocation();

  const handleExitDemo = () => {
    resetDemoSession();
    navigate('/app/login', { replace: true });
  };

  const mobilePrimaryItems = navItems.filter((i) => i.mobilePrimary).slice(0, 4);

  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Persistent Demo Mode Warning Banner */}
      <div className="sticky top-0 z-40 border-b border-[var(--color-primary)]/30 bg-[var(--color-primary)] text-[var(--color-primary-foreground)] px-4 py-2">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>DEMO MODE — SAMPLE DATA ONLY</span>
            <span className="hidden sm:inline opacity-85">
              • Previewing: {roleLabel} (No real records accessed)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetDemoSession}
              className="inline-flex items-center gap-1 rounded-lg bg-black/15 px-2.5 py-1 hover:bg-black/25 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <Link
              to="/demo"
              className="hidden sm:inline-flex items-center rounded-lg bg-black/15 px-2.5 py-1 hover:bg-black/25"
            >
              Switch Role
            </Link>
            <button
              type="button"
              onClick={handleExitDemo}
              className="inline-flex items-center gap-1 rounded-lg bg-black/25 px-2.5 py-1 hover:bg-black/35 cursor-pointer"
            >
              <LogOut className="h-3 w-3" /> Exit Demo
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-[var(--sidebar-width)] lg:flex-col lg:border-r lg:border-[var(--nav-border)] bg-[var(--bg-surface)] shrink-0">
          <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-subtle)]">
            <Link to="/">
              <BrandLogo />
            </Link>
          </div>

          <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{userName}</span>
                <Badge variant="warning">{roleLabel}</Badge>
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{userMeta}</p>
            </div>
          </div>

          <nav className="flex-1 px-3 py-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path.split('/').length <= 3}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                    isActive
                      ? 'bg-[var(--nav-item-active-bg)] text-[var(--nav-item-active-text)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--nav-item-hover)]'
                  )
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
            <Button variant="secondary" size="sm" className="w-full" onClick={handleExitDemo}>
              <LogOut className="h-4 w-4" /> Return to Login
            </Button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {drawerOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawerOpen(false)}
                className="fixed inset-0 bg-[var(--bg-overlay)]"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.22 }}
                className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-[var(--bg-surface)] border-r border-[var(--nav-border)]"
              >
                <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="p-2 text-[var(--text-muted)] cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path.split('/').length <= 3}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-[var(--nav-item-active-bg)] text-[var(--nav-item-active-text)] font-semibold'
                            : 'text-[var(--text-secondary)]'
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </nav>
                <div className="p-3 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" className="w-full" onClick={handleExitDemo}>
                    Exit Demo & Return to Login
                  </Button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="flex h-14 items-center justify-between border-b border-[var(--nav-border)] bg-[var(--nav-bg)] px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open demo menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold">{roleLabel}</span>
            </div>
            <ThemeToggle />
          </header>

          <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-8 max-w-7xl w-full mx-auto">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </main>

          {/* Mobile Bottom Bar */}
          {mobilePrimaryItems.length > 0 && (
            <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 flex h-[var(--mobile-nav-height)] items-center justify-around border-t border-[var(--nav-border)] bg-[var(--nav-bg)] px-2 backdrop-blur-md lg:hidden">
              {mobilePrimaryItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path.split('/').length <= 3}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium',
                      isActive ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--text-muted)]'
                    )
                  }
                >
                  {item.icon}
                  <span className="truncate max-w-[68px]">{item.label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)] cursor-pointer"
              >
                <Menu className="h-5 w-5" />
                <span>More</span>
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
