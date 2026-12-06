import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Hash, Lock, ArrowLeft, Info } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { authService, type AuthActionResult } from '@/services/authService';

export function StudentLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuthActionResult | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!enrollmentNumber.trim() || !password) {
      setError('Please enter both your Enrollment Number and Password.');
      return;
    }

    setLoading(true);
    const res = await authService.loginStudent({ enrollmentNumber, password });
    setLoading(false);
    setResult(res);

    if (res.ok) {
      navigate(fromPath && fromPath.startsWith('/student') ? fromPath : '/student', {
        replace: true,
      });
    }
  };

  return (
    <AuthLayout
      title="Student Academic Portal"
      subtitle="Sign in with your RGPV Enrollment Number to access attendance, syllabus, notes, fees, and campus updates."
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Welcome
          </Link>
          <Badge variant="primary">Student</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Student Login</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Use your BIST / RGPV Enrollment Number and password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Enrollment Number"
            placeholder="e.g. 0112CS231042"
            value={enrollmentNumber}
            onChange={(e) => setEnrollmentNumber(e.target.value.toUpperCase())}
            leftIcon={<Hash className="h-4 w-4" />}
            autoComplete="username"
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="h-4 w-4" />}
            autoComplete="current-password"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            required
          />

          <div className="flex items-center justify-between text-xs">
            <Link
              to="/forgot-password"
              className="font-medium text-[var(--color-primary)] hover:underline"
            >
              Forgot Password?
            </Link>
            <Link
              to="/login/faculty"
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Faculty Login →
            </Link>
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
            Sign In to Student Portal
          </Button>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-col gap-2 text-center text-xs text-[var(--text-secondary)]">
          <span>
            New to BIST Campus Connect?{' '}
            <Link
              to="/register/student"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              Create Student Account
            </Link>
          </span>
          <Link
            to="/app/login"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-2"
          >
            Unified App Login
          </Link>
          <Link
            to="/demo"
            className="text-[var(--color-primary)] font-medium hover:underline"
          >
            Try Demo Mode
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
