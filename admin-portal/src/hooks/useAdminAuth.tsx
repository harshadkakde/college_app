import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export type AdminRolePreset =
  | 'academic_admin'
  | 'attendance_admin'
  | 'content_admin'
  | 'finance_admin';

export interface AdminUser {
  id: string;
  adminProfileId: string;
  adminCode: string;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  accountStatus: 'active' | 'deactivated';
  permissions: string[];
}

export type MfaStatus = 'loading' | 'aal2' | 'needs_challenge' | 'needs_enrollment';

export function resolveMfaStatus(
  currentLevel: string | null | undefined,
  verifiedTotpCount: number
): MfaStatus {
  if (currentLevel === 'aal2') return 'aal2';
  return verifiedTotpCount > 0 ? 'needs_challenge' : 'needs_enrollment';
}

interface AdminAuthContextValue {
  session: Session | null;
  admin: AdminUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  mfaStatus: MfaStatus;
  hasPermission: (perm: string) => boolean;
  signOut: () => Promise<void>;
  refreshAdmin: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

async function fetchAdminProfile(userId: string): Promise<AdminUser | null> {
  if (!supabase) return null;

  const { data: userRow } = await supabase
    .from('users')
    .select('id, role, account_status')
    .eq('id', userId)
    .single();

  if (!userRow || userRow.role !== 'admin' || userRow.account_status !== 'active') {
    return null;
  }

  const { data: ap } = await supabase
    .from('admin_profiles')
    .select('id, admin_code, verified_email, full_name, is_super_admin, account_status')
    .eq('user_id', userId)
    .single();

  if (!ap || ap.account_status !== 'active') return null;

  const { data: perms } = await supabase
    .from('admin_permissions')
    .select('permission_key')
    .eq('admin_id', ap.id);

  return {
    id: userId,
    adminProfileId: ap.id,
    adminCode: ap.admin_code,
    email: ap.verified_email,
    fullName: ap.full_name,
    isSuperAdmin: Boolean(ap.is_super_admin),
    accountStatus: ap.account_status,
    permissions: (perms ?? []).map((p) => p.permission_key),
  };
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [mfaStatus, setMfaStatus] = useState<MfaStatus>('loading');
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const syncSession = useCallback(async (next: Session | null) => {
    if (!next?.user || !supabase) {
      setAdmin(null);
      setMfaStatus('needs_enrollment');
      setLoading(false);
      return;
    }
    const resolved = await fetchAdminProfile(next.user.id);
    setAdmin(resolved);

    if (resolved) {
      const [{ data: aalData }, { data: factorsData }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      const verifiedTotp = (factorsData?.totp ?? []).filter((f) => f.status === 'verified').length;
      setMfaStatus(resolveMfaStatus(aalData?.currentLevel, verifiedTotp));
    } else {
      setMfaStatus('needs_enrollment');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      syncSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_ev, next) => {
      if (!active) return;
      setSession(next);
      syncSession(next);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [syncSession]);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!admin) return false;
      if (admin.isSuperAdmin) return true;
      return admin.permissions.includes(perm);
    },
    [admin]
  );

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setAdmin(null);
    setMfaStatus('needs_enrollment');
  }, []);

  const refreshAdmin = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    if (data.session?.user) await syncSession(data.session);
  }, [syncSession]);

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        admin,
        loading,
        isAuthenticated: Boolean(session && admin),
        mfaStatus,
        hasPermission,
        signOut,
        refreshAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
