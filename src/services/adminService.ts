import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export const ADMIN_PERMISSION_KEYS = [
  { key: 'manage_students', label: 'Student Management' },
  { key: 'manage_faculty', label: 'Faculty Approvals & Management' },
  { key: 'manage_departments', label: 'Departments & Branches' },
  { key: 'manage_sessions', label: 'Semesters & Academic Sessions' },
  { key: 'manage_subjects', label: 'Subject Allocation' },
  { key: 'view_attendance', label: 'Attendance Oversight' },
  { key: 'manage_notices', label: 'College-Wide Notices' },
  { key: 'csv_import', label: 'Authorized CSV Imports' },
  { key: 'view_audit_logs', label: 'Audit & Security Logs' },
] as const;

export type AdminPermissionKey = (typeof ADMIN_PERMISSION_KEYS)[number]['key'];

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input.trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateOneTimeInvitationKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `BIST-ADM-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}`;
}

export interface AdminProfileRow {
  id: string;
  userId: string;
  adminCode: string;
  verifiedEmail: string;
  fullName: string;
  isSuperAdmin: boolean;
  accountStatus: 'active' | 'deactivated';
  lastLoginAt: string | null;
  permissions: string[];
}

export interface AdminInvitationRow {
  id: string;
  invitedEmail: string;
  assignedPermissions: string[];
  status: 'pending' | 'used' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface AdminActivityLogRow {
  id: string;
  actorEmail: string | null;
  action: string;
  targetType: string | null;
  status: 'success' | 'rejected' | 'failed';
  details: Record<string, unknown>;
  createdAt: string;
}

export const adminService = {
  async loginAdminStep1(email: string, password: string): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return { ok: false, message: 'Invalid administrator credentials.' };
    }

    // Verify admin role & active status server-side via RLS-protected query
    const { data: adminProfile } = await supabase
      .from('admin_profiles')
      .select('id, account_status')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (!adminProfile || adminProfile.account_status !== 'active') {
      await supabase.auth.signOut();
      return { ok: false, message: 'Invalid administrator credentials.' };
    }

    // Send secondary Email OTP verification challenge
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });

    if (otpError) {
      return { ok: false, message: otpError.message };
    }

    return {
      ok: true,
      message: 'Credentials verified. Enter the 6-digit OTP sent to your verified email.',
    };
  },

  async verifyAdminLoginOtp(email: string, token: string): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'email',
    });

    if (error) {
      return { ok: false, message: 'Invalid or expired verification code.' };
    }

    await supabase.rpc('record_admin_login');
    return { ok: true, message: 'Administrator session verified.' };
  },

  async verifyInvitation(email: string, rawKey: string): Promise<{ valid: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { valid: false, message: 'Supabase is not configured in .env.local.' };
    }

    const tokenHash = await sha256Hex(rawKey);
    const { data, error } = await supabase.rpc('verify_admin_invitation', {
      p_invited_email: email.trim(),
      p_token_hash: tokenHash,
    });

    if (error || !data?.valid) {
      return { valid: false, message: data?.message || 'Invalid or expired invitation.' };
    }

    return { valid: true, message: 'Invitation verified. Proceed with email OTP verification.' };
  },

  async startInvitationSignUp(
    email: string,
    rawKey: string,
    password: string,
    fullName: string
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const check = await this.verifyInvitation(email, rawKey);
    if (!check.valid) {
      return { ok: false, message: check.message };
    }

    if (password.length < 10) {
      return { ok: false, message: 'Administrator password must be at least 10 characters.' };
    }

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    return {
      ok: true,
      message: 'OTP sent to your invited email. Enter the 6-digit code to activate your admin account.',
    };
  },

  async completeInvitationOtp(
    email: string,
    rawKey: string,
    fullName: string,
    otpToken: string
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error: otpError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otpToken.trim(),
      type: 'signup',
    });

    if (otpError) {
      return { ok: false, message: 'Invalid or expired OTP.' };
    }

    const tokenHash = await sha256Hex(rawKey);
    const { data, error } = await supabase.rpc('complete_admin_invitation', {
      p_invited_email: email.trim(),
      p_token_hash: tokenHash,
      p_full_name: fullName.trim(),
    });

    if (error || !data?.ok) {
      return { ok: false, message: data?.message || error?.message || 'Activation failed.' };
    }

    return { ok: true, message: 'Administrator account activated.' };
  },

  async createInvitation(
    invitedEmail: string,
    permissions: string[],
    expiresHours = 24
  ): Promise<{ ok: boolean; oneTimeKey?: string; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const oneTimeKey = generateOneTimeInvitationKey();
    const tokenHash = await sha256Hex(oneTimeKey);

    const { data, error } = await supabase.rpc('create_admin_invitation', {
      p_invited_email: invitedEmail.trim(),
      p_token_hash: tokenHash,
      p_permissions: permissions,
      p_expires_hours: expiresHours,
    });

    if (error || !data?.ok) {
      return { ok: false, message: error?.message || 'Failed to create invitation.' };
    }

    return {
      ok: true,
      oneTimeKey,
      message: 'One-time invitation generated. Share this key privately — it is hashed and never stored in plaintext.',
    };
  },

  async revokeInvitation(invitationId: string): Promise<{ ok: boolean }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false };
    const { data } = await supabase.rpc('revoke_admin_invitation', {
      p_invitation_id: invitationId,
    });
    return { ok: Boolean(data?.ok) };
  },

  async listInvitations(): Promise<AdminInvitationRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('admin_invitations')
      .select('id, invited_email, assigned_permissions, status, expires_at, created_at')
      .order('created_at', { ascending: false });

    return (data ?? []).map((r) => ({
      id: r.id,
      invitedEmail: r.invited_email,
      assignedPermissions: r.assigned_permissions ?? [],
      status: r.status,
      expiresAt: r.expires_at,
      createdAt: r.created_at,
    }));
  },

  async listAdminProfiles(): Promise<AdminProfileRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('admin_profiles')
      .select(
        `
        id, user_id, admin_code, verified_email, full_name, is_super_admin, account_status, last_login_at,
        admin_permissions ( permission_key )
      `
      )
      .order('created_at', { ascending: true });

    return (data ?? []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      adminCode: r.admin_code,
      verifiedEmail: r.verified_email,
      fullName: r.full_name,
      isSuperAdmin: r.is_super_admin,
      accountStatus: r.account_status,
      lastLoginAt: r.last_login_at,
      permissions: Array.isArray(r.admin_permissions)
        ? r.admin_permissions.map((p: { permission_key: string }) => p.permission_key)
        : [],
    }));
  },

  async updatePermissions(adminId: string, permissions: string[]): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    const { data } = await supabase.rpc('super_admin_update_permissions', {
      p_admin_id: adminId,
      p_permissions: permissions,
    });
    return Boolean(data?.ok);
  },

  async setAdminStatus(adminId: string, status: 'active' | 'deactivated'): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    const { data } = await supabase.rpc('super_admin_set_admin_status', {
      p_admin_id: adminId,
      p_status: status,
    });
    return Boolean(data?.ok);
  },

  async revokeSessions(userId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    const { data } = await supabase.rpc('super_admin_revoke_sessions', {
      p_target_user_id: userId,
    });
    return Boolean(data?.ok);
  },

  async listActivityLogs(): Promise<AdminActivityLogRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('admin_activity_logs')
      .select('id, actor_email, action, target_type, status, details, created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    return (data ?? []).map((l) => ({
      id: l.id,
      actorEmail: l.actor_email,
      action: l.action,
      targetType: l.target_type,
      status: l.status,
      details: (l.details as Record<string, unknown>) ?? {},
      createdAt: l.created_at,
    }));
  },
};
