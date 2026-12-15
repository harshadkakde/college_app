import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import type { ShellNavItem } from '@/layouts/DashboardShell';
import { cn } from '@/utils/cn';

interface FacultySidebarProps {
  userName: string;
  userMeta: string;
  navItems: ShellNavItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  onSignOut: () => void;
  mobile?: boolean;
}

export function FacultySidebar({
  userName,
  userMeta,
  navItems,
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  onSignOut,
  mobile = false,
}: FacultySidebarProps) {
  const isCompact = !mobile && collapsed;

  return (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-[var(--border-default)] px-4',
          isCompact ? 'justify-center' : 'justify-between'
        )}
      >
        <BrandLogo compact={isCompact} />
        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close faculty navigation"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--state-hover)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Faculty Profile Summary */}
      {!isCompact && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {userName}
            </span>
            <Badge variant="primary">Faculty</Badge>
          </div>
          <p className="mt-0.5 truncate text-xs font-mono text-[var(--text-muted)]">
            {userMeta || 'BIST Academic Staff'}
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path.split('/').length <= 2}
            onClick={onCloseMobile}
            title={isCompact ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-xl text-sm font-medium transition-colors',
                isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2',
                isActive
                  ? 'bg-[var(--nav-item-active-bg)] text-[var(--nav-item-active-text)] font-semibold border-l-2 border-[var(--color-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--nav-item-hover)] hover:text-[var(--text-primary)]'
              )
            }
          >
            <span className="shrink-0">{item.icon}</span>
            {!isCompact && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Sign Out */}
      <div className="border-t border-[var(--border-default)] p-2.5 pb-safe">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onSignOut();
          }}
          title="Sign Out"
          className={cn(
            'flex w-full items-center rounded-xl text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--state-hover)] hover:text-[var(--color-primary)] cursor-pointer',
            isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );
}
