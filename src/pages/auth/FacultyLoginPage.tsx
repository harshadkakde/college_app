import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Eye, EyeOff, Info, Lock } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';

export function FacultyLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const [facultyId, setFacultyId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuthActionResult | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!facultyId.trim() || !password) {
      setError('Please enter both your Faculty ID and Password.');
      return;
    }

    setLoading(true);
    const res = await authService.loginFaculty({ facultyId, password });
    setLoading(false);
    setResult(res);

    if (res.ok) {
      navigate(fromPath && fromPath.startsWith('/faculty') ? fromPath : '/faculty', {
        replace: true,
      });
    }
  };

  return (
    <AuthLayout
      title="Faculty Workspace"
      subtitle="Mark attendance, upload subject notes, publish departmental notices, and monitor student progress."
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
          <Badge variant="primary">Faculty</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Faculty Login</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Sign in with your institutional Faculty ID and password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Faculty ID"
            placeholder="e.g. BIST-FAC-204"
            value={facultyId}
            onChange={(e) => setFacultyId(e.target.value.toUpperCase())}
            leftIcon={<BadgeCheck className="h-4 w-4" />}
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
              to="/login/student"
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Student Login →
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
            Sign In to Faculty Portal
          </Button>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-col gap-2 text-center text-xs text-[var(--text-secondary)]">
          <span>
            New faculty member?{' '}
            <Link
              to="/register/faculty"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              Register Faculty Account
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
