import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { adminService } from '@/services/adminService';

export function AdminInviteRegisterPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState<'verify_key' | 'set_password' | 'verify_otp'>('verify_key');
  const [email, setEmail] = useState('');
  const [invitationKey, setInvitationKey] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleVerifyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    const res = await adminService.verifyInvitation(email, invitationKey);
    setLoading(false);
    if (!res.valid) {
      setError(res.message);
      return;
    }
    setInfo(res.message);
    setStep('set_password');
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await adminService.startInvitationSignUp(
      email,
      invitationKey,
      password,
      fullName
    );
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setInfo(res.message);
    setStep('verify_otp');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await adminService.completeInvitationOtp(
      email,
      invitationKey,
      fullName,
      otpCode
    );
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
      title="Invitation-Only Onboarding"
      subtitle="Administrator accounts can only be activated with a valid one-time Super Admin invitation key and email OTP."
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
            <ShieldCheck className="h-4 w-4" /> Private Invitation
          </span>
          <Badge variant="primary">One-Time Key</Badge>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Accept Admin Invitation</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Step {step === 'verify_key' ? '1 of 3' : step === 'set_password' ? '2 of 3' : '3 of 3'}
          </p>
        </div>

        {info && (
          <div className="rounded-xl bg-[var(--status-info-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-info)]">
            {info}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]">
            {error}
          </div>
        )}

        {step === 'verify_key' && (
          <form onSubmit={handleVerifyKey} className="space-y-4">
            <Input
              label="Invited Institutional Email"
              type="email"
              placeholder="invited.admin@bistbhopal.ac.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="One-Time Invitation Key"
              placeholder="BIST-ADM-..."
              value={invitationKey}
              onChange={(e) => setInvitationKey(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
              required
            />
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Verify Invitation Key
            </Button>
          </form>
        )}

        {step === 'set_password' && (
          <form onSubmit={handleCreateAccount} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="Administrator Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="h-4 w-4" />}
              required
            />
            <Input
              label="Create Password (Min 10 chars)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Send Email OTP & Continue
            </Button>
          </form>
        )}

        {step === 'verify_otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <Input
              label="6-Digit Email OTP"
              placeholder="Enter OTP sent to your email"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
              required
            />
            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Activate Administrator Account
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
