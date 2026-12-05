import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Mail } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService, type AuthActionResult } from '@/services/authService';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuthActionResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    const res = await authService.requestPasswordReset(identifier.trim());
    setLoading(false);
    setResult(res);
  };

  return (
    <AuthLayout
      title="Account Recovery"
      subtitle="Request a password reset link using your institutional email, Enrollment Number, or Faculty ID."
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
          <h2 className="text-2xl font-bold tracking-tight">Forgot Password</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter your registered email or campus ID to receive recovery instructions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email / Enrollment No. / Faculty ID"
            placeholder="e.g. aarav@bistbhopal.ac.in or 0112CS231042"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          {result && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-3 text-xs text-[var(--text-secondary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
              <span>{result.message}</span>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={loading}>
            Send Reset Link
          </Button>
        </form>

        <div className="text-center text-xs text-[var(--text-muted)]">
          Already have a recovery token?{' '}
          <Link to="/reset-password" className="font-semibold text-[var(--color-primary)] hover:underline">
            Reset Password
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
