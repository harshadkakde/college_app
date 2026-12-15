import React from 'react';
import { cn } from '@/utils/cn';

interface FacultyStatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  className?: string;
}

export function FacultyStatCard({ label, value, hint, icon, className }: FacultyStatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border-default)] bg-[var(--card-bg)] p-4 shadow-xs transition-colors hover:border-[var(--card-hover-border)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--color-primary)]">
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {value}
        </span>
      </div>
      {hint && <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}
