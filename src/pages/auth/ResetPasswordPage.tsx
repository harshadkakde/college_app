import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Lock } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AuthActionResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await authService.updatePassword(password);
    setLoading(false);
    setResult(res);
  };

  return (
    <AuthLayout
      title="Set New Password"
      subtitle="Choose a strong password for your BIST Campus Connect account."
    >
      <div className="space-y-6">
        <Link
          to="/login/student"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Password Reset</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter your new password below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="h-4 w-4" />}
            required
          />

          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Re-enter new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            leftIcon={<Lock className="h-4 w-4" />}
            required
          />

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
            Update Password
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
