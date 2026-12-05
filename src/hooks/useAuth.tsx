import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import type { AuthProfile, FacultyApprovalStatus } from '@/types/auth';

interface AuthContextValue {
  session: Session | null;
  profile: AuthProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchUserProfile(userId: string): Promise<AuthProfile | null> {
  if (!supabase) return null;

  const { data: userRow, error } = await supabase
    .from('users')
    .select('id, email, full_name, role, account_status')
    .eq('id', userId)
    .single();

  if (error || !userRow) return null;

  const profile: AuthProfile = {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    role: userRow.role,
    accountStatus: userRow.account_status,
  };

  if (userRow.role === 'student') {
    const { data: studentRow } = await supabase
      .from('students')
      .select('enrollment_number')
      .eq('user_id', userId)
      .maybeSingle();
    if (studentRow) {
      profile.enrollmentNumber = studentRow.enrollment_number;
    }
  } else if (userRow.role === 'faculty') {
    const { data: facultyRow } = await supabase
      .from('faculty')
      .select('faculty_id, approval_status')
      .eq('user_id', userId)
      .maybeSingle();
    if (facultyRow) {
      profile.facultyId = facultyRow.faculty_id;
      profile.facultyApprovalStatus = facultyRow.approval_status as FacultyApprovalStatus;
    }
  } else if (userRow.role === 'admin') {
    const { data: adminRow } = await supabase
      .from('admin_profiles')
      .select('id, admin_code, is_super_admin, account_status, mfa_verified')
      .eq('user_id', userId)
      .maybeSingle();

    if (adminRow) {
      profile.adminCode = adminRow.admin_code;
      profile.isSuperAdmin = Boolean(adminRow.is_super_admin);
      profile.adminAccountStatus = adminRow.account_status;
      profile.mfaVerified = Boolean(adminRow.mfa_verified);

      const { data: permRows } = await supabase
        .from('admin_permissions')
        .select('permission_key')
        .eq('admin_id', adminRow.id);

      profile.adminPermissions = (permRows ?? []).map((p) => p.permission_key);
    }
  }

  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadProfileForSession = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const resolved = await fetchUserProfile(nextSession.user.id);
    setProfile(resolved);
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
      loadProfileForSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      loadProfileForSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const resolved = await fetchUserProfile(session.user.id);
    setProfile(resolved);
  }, [session]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        isAuthenticated: Boolean(session && profile),
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
