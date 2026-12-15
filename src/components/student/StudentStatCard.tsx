import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { cn } from '@/utils/cn';

interface StudentStatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  to?: string;
  tone?: 'primary' | 'success' | 'warning' | 'neutral';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StudentStatCardProps['tone']>, string> = {
  primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  success: 'bg-[var(--status-success-soft)] text-[var(--status-success)]',
  warning: 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-primary)]',
};

export function StudentStatCard({
  label,
  value,
  hint,
  icon,
  to,
  tone = 'primary',
  className,
}: StudentStatCardProps) {
  const inner = (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'h-full rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-4 sm:p-5 shadow-[var(--card-shadow)] transition-colors hover:border-[var(--card-hover-border)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', TONE_CLASSES[tone])}>
          {icon}
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
      </div>
      <div className="mt-4">
        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {value}
        </p>
        {hint && (
          <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{hint}</p>
        )}
      </div>
    </motion.div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full focus:outline-none">
        {inner}
      </Link>
    );
  }

  return inner;
}
