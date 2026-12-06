import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Info,
  Lock,
  PlayCircle,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';
import { cn } from '@/utils/cn';

export function ApplicationLoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AuthActionResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!identifier.trim() || !password) {
      setError('Please enter your credentials.');
      return;
    }

    setLoading(true);
    const res =
      role === 'student'
        ? await authService.loginStudent({ enrollmentNumber: identifier, password })
        : await authService.loginFaculty({ facultyId: identifier, password });
    setLoading(false);
    setResult(res);

    if (res.ok) {
      navigate(role === 'student' ? '/app/student/dashboard' : '/app/faculty/dashboard', {
        replace: true,
      });
    }
  };

  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Compact Application Header */}
      <header className="pt-safe border-b border-[var(--border-subtle)] bg-[var(--nav-bg)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Website
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <div className="rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] sm:p-8 space-y-6">
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-bold tracking-tight">Campus App Sign In</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Select Student or Faculty to access your academic workspace.
            </p>
          </div>

          {/* Student & Faculty Switcher ONLY */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setError('');
                setResult(null);
              }}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all cursor-pointer',
                role === 'student'
                  ? 'bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              <GraduationCap className="h-4 w-4" />
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('faculty');
                setError('');
                setResult(null);
              }}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all cursor-pointer',
                role === 'faculty'
                  ? 'bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              <BookOpen className="h-4 w-4" />
              Faculty Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={role === 'student' ? 'Enrollment Number' : 'Faculty ID'}
              placeholder={role === 'student' ? 'e.g. 0112CS231042' : 'e.g. BIST-FAC-204'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
              leftIcon={role === 'student' ? <Hash className="h-4 w-4" /> : <BadgeCheck className="h-4 w-4" />}
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password"
                  className="p-1 text-[var(--text-muted)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="font-medium text-[var(--color-primary)] hover:underline">
                Forgot Password?
              </Link>
              <Link
                to={role === 'student' ? '/register/student' : '/register/faculty'}
                className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Register {role === 'student' ? 'Student' : 'Faculty'} →
              </Link>
            </div>

            {error && (
              <div className="rounded-xl bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]">
                {error}
              </div>
            )}

            {result && !result.ok && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-3 text-xs text-[var(--text-secondary)]">
                <Info className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                <span>{result.message}</span>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Sign In as {role === 'student' ? 'Student' : 'Faculty'}
            </Button>
          </form>

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2.5 text-center">
            <p className="text-xs text-[var(--text-muted)]">Want to preview without an account?</p>
            <Link to="/demo" className="block">
              <Button variant="outline" size="md" className="w-full">
                <PlayCircle className="h-4 w-4" />
                Try Demo
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
