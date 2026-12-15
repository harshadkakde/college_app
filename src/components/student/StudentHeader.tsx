import { Link } from 'react-router-dom';
import { Bell, Menu, Sparkles } from 'lucide-react';
import { NotificationCenter } from '@/components/common/NotificationCenter';
import { ThemeToggle } from '@/components/common/ThemeToggle';

interface StudentHeaderProps {
  userName: string;
  userMeta: string;
  noticesPath?: string;
  onOpenMore: () => void;
}

export function StudentHeader({
  userName,
  userMeta,
  noticesPath = '/student/notices',
  onOpenMore,
}: StudentHeaderProps) {
  const firstName = userName.split(' ')[0] || 'Student';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'ST';

  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--nav-bg)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMore}
            aria-label="Open student menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--color-primary)] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            to="/student/profile"
            className="flex items-center gap-2.5 min-w-0 group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-sm font-bold text-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20 transition-transform group-hover:scale-105">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  Hi, {firstName}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
                  <Sparkles className="h-2.5 w-2.5" />
                  Student
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {userMeta || 'BIST Campus Connect'}
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NotificationCenter />
          <Link
            to={noticesPath}
            aria-label="Campus Notices"
            title="Campus Notices"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
