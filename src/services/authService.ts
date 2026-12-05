import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import type { UserRole } from '@/types';

export interface AuthActionResult {
  ok: boolean;
  configured: boolean;
  message: string;
  requiresOtp?: boolean;
  role?: UserRole;
}

export interface StudentLoginPayload {
  enrollmentNumber: string;
  password: string;
}

export interface FacultyLoginPayload {
  facultyId: string;
  password: string;
}

export interface StudentRegisterPayload {
  fullName: string;
  enrollmentNumber: string;
  email: string;
  branch: string;
  semester: string;
  phone: string;
  password: string;
}

export interface FacultyRegisterPayload {
  fullName: string;
  facultyId: string;
  email: string;
  department: string;
  designation: string;
  phone: string;
  password: string;
}

const attemptTimestamps = new Map<string, number[]>();

function isRateLimited(key: string, maxAttempts = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (attemptTimestamps.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxAttempts) {
    attemptTimestamps.set(key, recent);
    return true;
  }
  recent.push(now);
  attemptTimestamps.set(key, recent);
  return false;
}

function validatePasswordPolicy(password: string, identifier: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (identifier && password.trim().toLowerCase() === identifier.trim().toLowerCase()) {
    return 'For security, your password cannot be the same as your Enrollment Number or Faculty ID.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain both letters and numbers.';
  }
  return null;
}

export const authService = {
  async loginStudent(payload: StudentLoginPayload): Promise<AuthActionResult> {
    if (isRateLimited(`login-student:${payload.enrollmentNumber}`)) {
      return {
        ok: false,
        configured: isSupabaseConfigured,
        message: 'Too many login attempts. Please wait 60 seconds before trying again.',
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message:
          'Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured in .env.local.',
      };
    }

    const { data: resolvedEmail, error: rpcError } = await supabase.rpc('resolve_login_email', {
      p_identifier: payload.enrollmentNumber.trim(),
      p_role: 'student',
    });

    if (rpcError || !resolvedEmail) {
      return {
        ok: false,
        configured: true,
        message: 'No activated student account found for this Enrollment Number.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail as string,
      password: payload.password,
    });

    if (error || !data.user) {
      return { ok: false, configured: true, message: error?.message ?? 'Invalid credentials.' };
    }

    await supabase.rpc('log_audit_event', {
      p_action: 'auth.student_login',
      p_entity_type: 'users',
      p_entity_id: data.user.id,
    });

    return { ok: true, configured: true, message: 'Signed in successfully.', role: 'student' };
  },

  async loginFaculty(payload: FacultyLoginPayload): Promise<AuthActionResult> {
    if (isRateLimited(`login-faculty:${payload.facultyId}`)) {
      return {
        ok: false,
        configured: isSupabaseConfigured,
        message: 'Too many login attempts. Please wait 60 seconds before trying again.',
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message:
          'Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured in .env.local.',
      };
    }

    const { data: resolvedEmail, error: rpcError } = await supabase.rpc('resolve_login_email', {
      p_identifier: payload.facultyId.trim(),
      p_role: 'faculty',
    });

    if (rpcError || !resolvedEmail) {
      return {
        ok: false,
        configured: true,
        message: 'No faculty account found for this Faculty ID.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail as string,
      password: payload.password,
    });

    if (error || !data.user) {
      return { ok: false, configured: true, message: error?.message ?? 'Invalid credentials.' };
    }

    await supabase.rpc('log_audit_event', {
      p_action: 'auth.faculty_login',
      p_entity_type: 'users',
      p_entity_id: data.user.id,
    });

    return { ok: true, configured: true, message: 'Signed in successfully.', role: 'faculty' };
  },

  async registerStudent(payload: StudentRegisterPayload): Promise<AuthActionResult> {
    const policyError = validatePasswordPolicy(payload.password, payload.enrollmentNumber);
    if (policyError) {
      return { ok: false, configured: isSupabaseConfigured, message: policyError };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message:
          'Supabase is not configured in .env.local. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to verify enrollment master records and send OTP.',
      };
    }

    const { data: check, error: checkError } = await supabase.rpc('verify_student_master_record', {
      p_enrollment_number: payload.enrollmentNumber.trim(),
      p_institutional_email: payload.email.trim(),
    });

    if (checkError || !check?.eligible) {
      return {
        ok: false,
        configured: true,
        message:
          check?.reason ??
          checkError?.message ??
          'Enrollment number could not be verified against authorized student master records.',
      };
    }

    const { error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        data: {
          role: 'student',
          full_name: payload.fullName.trim(),
          enrollment_number: payload.enrollmentNumber.trim().toUpperCase(),
          branch: payload.branch,
          semester: payload.semester,
          phone: payload.phone.trim(),
        },
      },
    });

    if (error) {
      return { ok: false, configured: true, message: error.message };
    }

    return {
      ok: true,
      configured: true,
      requiresOtp: true,
      message: 'Verification OTP sent to your institutional email. Enter the 6-digit code to activate your account.',
    };
  },

  async verifyStudentOtp(
    email: string,
    token: string,
    enrollmentNumber: string
  ): Promise<AuthActionResult> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message: 'Supabase is not configured in .env.local.',
      };
    }

    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'signup',
    });

    if (error) {
      return { ok: false, configured: true, message: error.message };
    }

    const { data: activation, error: actError } = await supabase.rpc(
      'activate_verified_student',
      { p_enrollment_number: enrollmentNumber.trim() }
    );

    if (actError || !activation?.ok) {
      return {
        ok: false,
        configured: true,
        message: activation?.reason ?? actError?.message ?? 'Account activation failed.',
      };
    }

    return {
      ok: true,
      configured: true,
      message: 'Email verified and student account activated! Redirecting...',
      role: 'student',
    };
  },

  async registerFaculty(payload: FacultyRegisterPayload): Promise<AuthActionResult> {
    const policyError = validatePasswordPolicy(payload.password, payload.facultyId);
    if (policyError) {
      return { ok: false, configured: isSupabaseConfigured, message: policyError };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message:
          'Supabase is not configured in .env.local. Configure credentials to submit faculty registration for admin approval.',
      };
    }

    const { error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        data: {
          role: 'faculty',
          full_name: payload.fullName.trim(),
          faculty_id: payload.facultyId.trim().toUpperCase(),
          department: payload.department,
          designation: payload.designation,
          phone: payload.phone.trim(),
        },
      },
    });

    if (error) {
      return { ok: false, configured: true, message: error.message };
    }

    return {
      ok: true,
      configured: true,
      message:
        'Faculty registration submitted. Verify your email; access will be granted only after Admin approval.',
    };
  },

  async requestPasswordReset(identifier: string): Promise<AuthActionResult> {
    if (isRateLimited(`reset:${identifier}`, 3, 120_000)) {
      return {
        ok: false,
        configured: isSupabaseConfigured,
        message: 'Please wait 2 minutes before requesting another password reset.',
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message: 'Supabase is not configured in .env.local.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(identifier.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      return { ok: false, configured: true, message: error.message };
    }

    return {
      ok: true,
      configured: true,
      message: 'If an account matches that email, password reset instructions have been sent.',
    };
  },

  async updatePassword(newPassword: string): Promise<AuthActionResult> {
    const policyError = validatePasswordPolicy(newPassword, '');
    if (policyError) {
      return { ok: false, configured: isSupabaseConfigured, message: policyError };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        configured: false,
        message: 'Supabase is not configured in .env.local.',
      };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      return { ok: false, configured: true, message: error.message };
    }

    return { ok: true, configured: true, message: 'Password updated successfully.' };
  },
};
