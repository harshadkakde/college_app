import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';

export function UnauthorizedPage() {
  const { profile, signOut } = useAuth();

  const homePath =
    profile?.role === 'faculty'
      ? '/faculty'
      : profile?.role === 'admin'
      ? '/admin'
      : profile?.role === 'student'
      ? '/student'
      : '/';

  return (
    <AuthLayout
      title="Access Restricted"
      subtitle="BIST Campus Connect enforces strict Role-Based Access Control (RBAC) and PostgreSQL Row-Level Security."
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
          <ShieldOff className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold">403 — Unauthorized Access</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Your current role ({profile?.role ?? 'guest'}) does not have permission to view this
            resource. This attempt has been rejected.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link to={homePath}>
            <Button className="w-full sm:w-auto">Return to My Portal</Button>
          </Link>
          {profile && (
            <Button variant="secondary" onClick={signOut}>
              Sign Out
            </Button>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}
