import { GraduationCap } from 'lucide-react';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm">
        <GraduationCap className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            BIST Campus Connect
          </span>
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            BIST Bhopal • RGPV
          </span>
        </div>
      )}
    </div>
  );
}
