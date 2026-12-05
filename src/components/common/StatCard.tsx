import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export function StatCard({ label, value, hint, icon, className }: StatCardProps) {
  return (
    <Card interactive className={cn('overflow-hidden', className)}>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {label}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {value}
            </p>
            {hint && (
              <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{hint}</p>
            )}
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
