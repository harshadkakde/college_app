import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Info, Lock, Mail, Phone, User } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';

export function FacultyRegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    facultyId: '',
    email: '',
    department: 'Computer Science & Engineering',
    designation: 'Assistant Professor',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AuthActionResult | null>(null);

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await authService.registerFaculty({
      fullName: form.fullName,
      facultyId: form.facultyId,
      email: form.email,
      department: form.department,
      designation: form.designation,
      phone: form.phone,
      password: form.password,
    });
    setLoading(false);
    setResult(res);
  };

  return (
    <AuthLayout
      title="Faculty Onboarding"
      subtitle="Register your BIST Bhopal faculty credentials for attendance management, notes sharing, and departmental notices."
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/login/faculty"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Login
          </Link>
          <Badge variant="primary">Faculty Sign Up</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Create Faculty Account</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Prepared for Phase 2 Supabase verification.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Full Name"
            placeholder="Dr. Rajesh Kumar Verma"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            leftIcon={<User className="h-4 w-4" />}
            required
          />

          <Input
            label="Faculty ID"
            placeholder="BIST-FAC-204"
            value={form.facultyId}
            onChange={(e) => update('facultyId', e.target.value.toUpperCase())}
            leftIcon={<BadgeCheck className="h-4 w-4" />}
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">Department</label>
              <select
                value={form.department}
                onChange={(e) => update('department', e.target.value)}
                className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--input-focus-border)] focus:outline-none"
              >
                <option>Computer Science & Engineering</option>
                <option>Information Technology</option>
                <option>Electronics & Communication</option>
                <option>Mechanical Engineering</option>
                <option>Civil Engineering</option>
                <option>Basic Sciences & Humanities</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-primary)]">Designation</label>
              <select
                value={form.designation}
                onChange={(e) => update('designation', e.target.value)}
                className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--input-focus-border)] focus:outline-none"
              >
                <option>Professor</option>
                <option>Associate Professor</option>
                <option>Assistant Professor</option>
                <option>Lab Instructor</option>
                <option>HOD</option>
              </select>
            </div>
          </div>

          <Input
            label="Official Email"
            type="email"
            placeholder="faculty@bistbhopal.ac.in"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Input
            label="Phone Number"
            type="tel"
            placeholder="+91 94250 11223"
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
            Register Faculty Account
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
