import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, LogOut, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { StudentBottomNav } from '@/components/student/StudentBottomNav';
import { StudentHeader } from '@/components/student/StudentHeader';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import type { ShellNavItem } from '@/layouts/DashboardShell';
import { cn } from '@/utils/cn';

interface StudentLayoutProps {
  userName: string;
  userMeta: string;
  navItems: ShellNavItem[];
  noticesPath?: string;
}

export function StudentLayout({
  userName,
  userMeta,
  navItems,
  noticesPath = '/student/notices',
}: StudentLayoutProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const location = useLocation();
  const { signOut } = useAuth();

  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      {/* Desktop Compact Navigation Rail */}
      <aside
        aria-label="Student navigation rail"
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[width] duration-200',
          railExpanded ? 'lg:w-60' : 'lg:w-[92px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-[var(--border-subtle)] px-3',
            railExpanded ? 'justify-between px-4' : 'justify-center'
          )}
        >
          <BrandLogo compact={!railExpanded} />
          {railExpanded && (
            <button
              type="button"
              onClick={() => setRailExpanded(false)}
              aria-label="Collapse navigation rail"
              className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--state-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 rotate-180" />
            </button>
          )}
        </div>

        {!railExpanded && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setRailExpanded(true)}
              aria-label="Expand navigation rail"
              title="Expand navigation"
              className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--state-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path.split('/').length <= 2}
              title={item.label}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-2xl transition-all',
                  railExpanded
                    ? 'gap-3 px-3.5 py-2.5 text-sm font-medium'
                    : 'flex-col justify-center gap-1 px-1.5 py-2.5 text-[10px] font-medium text-center',
                  isActive
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--state-hover)] hover:text-[var(--text-primary)]'
                )
              }
            >
              <span className="shrink-0">{item.icon}</span>
              <span className={cn(railExpanded ? 'truncate' : 'line-clamp-1 leading-tight')}>
                {item.label}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-2.5">
          <button
            type="button"
            onClick={() => signOut()}
            title="Sign Out"
            className={cn(
              'flex w-full items-center rounded-2xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--state-hover)] hover:text-[var(--color-primary)] cursor-pointer',
              railExpanded
                ? 'gap-3 px-3.5 py-2.5 text-sm font-medium'
                : 'flex-col justify-center gap-1 py-2 text-[10px] font-medium'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{railExpanded ? 'Sign Out' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile "More" Bottom Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-x-0 bottom-0 max-h-[85vh] flex flex-col rounded-t-3xl border-t border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-semibold text-[var(--text-primary)]">
                      {userName}
                    </span>
                    <Badge variant="primary">Student</Badge>
                  </div>
                  <p className="truncate text-xs text-[var(--text-muted)]">{userMeta}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close student menu"
                  className="rounded-2xl p-2 text-[var(--text-muted)] hover:bg-[var(--state-hover)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path.split('/').length <= 2}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center text-xs font-medium transition-colors',
                          isActive
                            ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)]'
                        )
                      }
                    >
                      {item.icon}
                      <span className="line-clamp-2 leading-tight">{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] p-4 pb-safe">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    signOut();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--state-active)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding] duration-200',
          railExpanded ? 'lg:pl-60' : 'lg:pl-[92px]'
        )}
      >
        <StudentHeader
          userName={userName}
          userMeta={userMeta}
          noticesPath={noticesPath}
          onOpenMore={() => setMoreOpen(true)}
        />

        <main className="flex-1 px-4 py-5 pb-28 sm:px-6 sm:py-6 lg:pb-10 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </AnimatePresence>
        </main>

        <StudentBottomNav
          items={mobilePrimaryItems}
          onOpenMore={() => setMoreOpen(true)}
        />
      </div>
    </div>
  );
}
