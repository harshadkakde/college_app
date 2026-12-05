import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Hash, Info, KeyRound, Lock, Mail, Phone, User } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    enrollmentNumber: '',
    email: '',
    branch: 'CSE',
    semester: '5',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AuthActionResult | null>(null);

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await authService.registerStudent({
      fullName: form.fullName,
      enrollmentNumber: form.enrollmentNumber,
      email: form.email,
      branch: form.branch,
      semester: form.semester,
      phone: form.phone,
      password: form.password,
    });
    setLoading(false);
    setResult(res);

    if (res.ok && res.requiresOtp) {
      setOtpStep(true);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await authService.verifyStudentOtp(form.email, otpCode, form.enrollmentNumber);
    setLoading(false);
    setResult(res);

    if (res.ok) {
      navigate('/student', { replace: true });
    }
  };

  return (
    <AuthLayout
      title="Student Registration"
      subtitle="Register with your BIST Bhopal enrollment details. Your profile will sync directly with Supabase in Phase 2."
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/login/student"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Login
          </Link>
          <Badge variant="primary">Student Sign Up</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Create Student Account</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter your academic and contact details below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Full Name"
            placeholder="Aarav Sharma"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            leftIcon={<User className="h-4 w-4" />}
            required
          />

          <Input
            label="RGPV Enrollment Number"
            placeholder="0112CS231042"
            value={form.enrollmentNumber}
            onChange={(e) => update('enrollmentNumber', e.target.value.toUpperCase())}
            leftIcon={<Hash className="h-4 w-4" />}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">Branch</label>
              <select
                value={form.branch}
                onChange={(e) => update('branch', e.target.value)}
                className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--input-focus-border)] focus:outline-none"
              >
                <option value="CSE">CSE</option>
                <option value="IT">IT</option>
                <option value="EC">EC</option>
                <option value="ME">ME</option>
                <option value="CE">CE</option>
                <option value="AIML">CSE (AI & ML)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">Semester</label>
              <select
                value={form.semester}
                onChange={(e) => update('semester', e.target.value)}
                className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--input-focus-border)] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Institutional / Personal Email"
            type="email"
            placeholder="student@bistbhopal.ac.in"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Input
            label="Mobile Number"
            type="tel"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            leftIcon={<Phone className="h-4 w-4" />}
            required
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Re-enter"
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
          </div>

          {error && (
            <div className="rounded-xl bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]">
              {error}
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-3 text-xs text-[var(--text-secondary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
              <span>{result.message}</span>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={loading}>
            Register Student Account
          </Button>
        </form>

        {otpStep && (
          <form
            onSubmit={handleVerifyOtp}
            className="space-y-3 border-t border-[var(--border-subtle)] pt-4"
          >
            <Input
              label="6-Digit Email OTP"
              placeholder="Enter OTP sent to your institutional email"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
              required
            />
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Verify OTP & Activate Account
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
