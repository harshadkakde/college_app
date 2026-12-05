import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  requiredPermission?: string;
  requireSuperAdmin?: boolean;
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  requiredPermission,
  requireSuperAdmin = false,
  children,
}: ProtectedRouteProps) {
  const { loading, isAuthenticated, profile, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-dvh bg-[var(--bg-app)] p-6 flex items-center justify-center">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  // Fail-closed: unauthenticated requests are redirected to the appropriate login screen
  if (!isAuthenticated || !profile) {
    const loginPath = allowedRoles.includes('admin')
      ? '/admin/login'
      : allowedRoles.includes('faculty')
      ? '/login/faculty'
      : '/login/student';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  // Role check: prevent students/faculty from accessing admin routes and vice versa
  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Admin-specific security checks
  if (profile.role === 'admin') {
    if (profile.adminAccountStatus !== 'active') {
      return (
        <div className="min-h-dvh bg-[var(--bg-app)] p-4 flex items-center justify-center">
          <Card className="max-w-md w-full">
            <CardContent className="p-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold">Administrator Account Deactivated</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Your administrator profile is inactive or deactivated. Contact the Super Admin.
              </p>
              <Button variant="secondary" onClick={signOut} className="w-full">
                Sign Out
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    if (requireSuperAdmin && !profile.isSuperAdmin) {
      return <Navigate to="/unauthorized" replace />;
    }

    if (
      requiredPermission &&
      !profile.isSuperAdmin &&
      !(profile.adminPermissions ?? []).includes(requiredPermission)
    ) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // Faculty must be explicitly approved by Admin before accessing Faculty portal
  if (profile.role === 'faculty' && profile.facultyApprovalStatus !== 'approved') {
    return (
      <div className="min-h-dvh bg-[var(--bg-app)] p-4 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-warning-soft)] text-[var(--status-warning)]">
              <Clock className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold">Faculty Approval Pending</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Your email is verified, but your Faculty ID ({profile.facultyId || 'pending'}) requires
              institutional Admin approval before permissions are granted.
            </p>
            <Button variant="secondary" onClick={signOut} className="w-full">
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Account must be active (OTP verified)
  if (profile.accountStatus !== 'active') {
    return (
      <div className="min-h-dvh bg-[var(--bg-app)] p-4 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold">Account Activation Required</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Current status: <strong>{profile.accountStatus}</strong>. Complete email OTP
              verification or contact BIST Administration.
            </p>
            <Button variant="secondary" onClick={signOut} className="w-full">
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
