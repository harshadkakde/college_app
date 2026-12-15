import { Link } from 'react-router-dom';
import { Bell, CalendarCheck, FileUp, Menu } from 'lucide-react';
import { NotificationCenter } from '@/components/common/NotificationCenter';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/Badge';

interface FacultyHeaderProps {
  userName: string;
  noticesPath?: string;
  onOpenDrawer: () => void;
}

export function FacultyHeader({
  userName,
  noticesPath = '/faculty/notices',
  onOpenDrawer,
}: FacultyHeaderProps) {
  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-[var(--border-default)] bg-[var(--nav-bg)] backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open faculty menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--state-hover)] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                Academic Productivity Workspace
              </span>
              <Badge variant="neutral" className="hidden md:inline-flex">
                Faculty Portal
              </Badge>
            </div>
            <p className="hidden sm:block truncate text-xs text-[var(--text-muted)]">
              Signed in as {userName} · BIST Bhopal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/faculty/attendance"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 py-2 text-xs font-semibold text-[var(--color-primary-foreground)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            Attendance
          </Link>
          <Link
            to="/faculty/notes"
            className="hidden xl:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary)]"
          >
            <FileUp className="h-3.5 w-3.5" />
            Upload Notes
          </Link>
          <NotificationCenter />
          <Link
            to={noticesPath}
            aria-label="Faculty Notices"
            title="Faculty Notices"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--text-primary)]"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
