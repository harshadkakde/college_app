import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';

export function AdminStatusBadge() {
  const { mfaStatus } = useAdminAuth();
  const isAal2 = mfaStatus === 'aal2';

  return (
    <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium">
      {isAal2 ? (
        <>
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-[var(--text-primary)]">AAL2 Verified</span>
        </>
      ) : (
        <>
          <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <span className="text-[var(--text-muted)]">MFA Pending</span>
        </>
      )}
    </div>
  );
}
