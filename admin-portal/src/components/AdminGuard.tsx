import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { Button } from '@/components/ui/Primitives';

export function AdminGuard({
  requiredPermission,
  requireSuperAdmin = false,
  children,
}: {
  requiredPermission?: string;
  requireSuperAdmin?: boolean;
  children: React.ReactNode;
}) {
  const { loading, isAuthenticated, admin, mfaStatus, hasPermission, signOut } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f7f7f8]">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#c94c4c] border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated || !admin || mfaStatus !== 'aal2') {
    return <Navigate to="/login" replace />;
  }

  if ((requireSuperAdmin && !admin.isSuperAdmin) || (requiredPermission && !hasPermission(requiredPermission))) {
    return (
      <div className="p-8 max-w-md mx-auto text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#c94c4c]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold">403 — Insufficient Admin Permissions</h2>
        <p className="text-sm text-[#4a4a52]">
          Your administrator account ({admin.adminCode}) does not have permission for this module.
        </p>
        <Button variant="secondary" onClick={signOut}>Sign Out</Button>
      </div>
    );
  }

  return <>{children}</>;
}
