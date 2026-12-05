import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { NotificationCenter } from '@/components/common/NotificationCenter';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

export interface ShellNavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  mobilePrimary?: boolean;
}

interface DashboardShellProps {
  roleLabel: string;
  userName: string;
  userMeta: string;
  navItems: ShellNavItem[];
  noticesPath?: string;
}

export function DashboardShell({
  roleLabel,
  userName,
  userMeta,
  navItems,
  noticesPath,
}: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const { signOut } = useAuth();

  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);

  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[var(--sidebar-width)] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--nav-border)] bg-[var(--bg-surface)] z-30">
        <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-subtle)]">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
          <div className="rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {userName}
              </span>
              <Badge variant="primary">{roleLabel}</Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{userMeta}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label={`${roleLabel} Navigation`}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path.split('/').length <= 2}
              className={({ isActive }) =>
                cn(
                  'theme-transition flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                  isActive
                    ? 'bg-[var(--nav-item-active-bg)] text-[var(--nav-item-active-text)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--nav-item-hover)] hover:text-[var(--text-primary)]'
                )
              }
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <button
            type="button"
            onClick={() => signOut()}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--nav-item-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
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
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-[var(--bg-surface)] border-r border-[var(--nav-border)] shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--state-hover)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{userName}</span>
                  <Badge variant="primary">{roleLabel}</Badge>
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{userMeta}</p>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path.split('/').length <= 2}
                    onClick={() => setDrawerOpen(false)}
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

              <div className="border-t border-[var(--border-subtle)] p-3 pb-safe">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    signOut();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--nav-item-hover)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-[var(--sidebar-width)] min-w-0">
        {/* Sticky Top Bar */}
        <header className="pt-safe sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--nav-border)] bg-[var(--nav-bg)] px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--state-hover)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-[var(--text-primary)] lg:hidden">
                  BIST Connect
                </span>
                <span className="hidden lg:inline text-sm font-medium text-[var(--text-secondary)]">
                  Bansal Institute of Science and Technology, Bhopal
                </span>
                <Badge variant="neutral" className="hidden sm:inline-flex">
                  {roleLabel}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationCenter />
            {noticesPath && (
              <Link
                to={noticesPath}
                aria-label="Campus Notices"
                title="Campus Notices"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--text-primary)]"
              >
                <Bell className="h-4 w-4" />
              </Link>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Route Content */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        {mobilePrimaryItems.length > 0 && (
          <nav
            aria-label="Mobile quick navigation"
            className="pb-safe fixed inset-x-0 bottom-0 z-20 flex h-[var(--mobile-nav-height)] items-center justify-around border-t border-[var(--nav-border)] bg-[var(--nav-bg)] px-2 backdrop-blur-md lg:hidden"
          >
            {mobilePrimaryItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path.split('/').length <= 2}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium min-w-[60px]',
                    isActive
                      ? 'text-[var(--color-primary)] font-semibold'
                      : 'text-[var(--text-muted)]'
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
              className="flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)] min-w-[60px] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
