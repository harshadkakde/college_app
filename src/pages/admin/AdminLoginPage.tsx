import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { adminService } from '@/services/adminService';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    const res = await adminService.loginAdminStep1(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setMessage(res.message);
    setOtpStep(true);
  };

  const handleStep2Otp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await adminService.verifyAdminLoginOtp(email, otpToken);
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    await refreshProfile();
    navigate('/admin/dashboard', { replace: true });
  };

  return (
    <AuthLayout
      title="Restricted Administration"
      subtitle="Authorized institutional administrators only. Verified email and OTP verification are required."
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
            <ShieldCheck className="h-4 w-4" /> Private Portal
          </span>
          <Badge variant="warning">MFA / OTP Required</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Administrator Sign In</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter your verified administrator credentials.
          </p>
        </div>

        {!otpStep ? (
          <form onSubmit={handleStep1} className="space-y-4">
            <Input
              label="Verified Email"
              type="email"
              placeholder="admin@bistbhopal.ac.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
            {error && (
              <div className="rounded-xl bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]">
                {error}
              </div>
            )}
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Verify Credentials & Send OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleStep2Otp} className="space-y-4">
            {message && (
              <div className="rounded-xl bg-[var(--status-info-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-info)]">
                {message}
              </div>
            )}
            <Input
              label="6-Digit Verification OTP"
              placeholder="Enter OTP from your email"
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
              required
            />
            {error && (
              <div className="rounded-xl bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]">
                {error}
              </div>
            )}
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Complete Administrator Login
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
