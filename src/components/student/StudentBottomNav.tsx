import { NavLink } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import type { ShellNavItem } from '@/layouts/DashboardShell';
import { cn } from '@/utils/cn';

interface StudentBottomNavProps {
  items: ShellNavItem[];
  onOpenMore: () => void;
}

export function StudentBottomNav({ items, onOpenMore }: StudentBottomNavProps) {
  if (items.length === 0) return null;

  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 px-3 pb-3 lg:hidden pointer-events-none">
      <nav
        aria-label="Student mobile navigation"
        className="pointer-events-auto mx-auto flex max-w-md items-center justify-around rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-2 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl"
      >
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path.split('/').length <= 2}
            className={({ isActive }) =>
              cn(
                'flex min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium transition-all',
                isActive
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )
            }
          >
            {item.icon}
            <span className="truncate max-w-[64px]">{item.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={onOpenMore}
          className="flex min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
        >
          <LayoutGrid className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
