import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, KeyRound, Lock, LogOut, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { useAdminAuth } from '@/hooks/useAdminAuth';

interface VerifiedTotpFactor {
  id: string;
  friendly_name?: string;
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, admin, mfaStatus, refreshAdmin, signOut } = useAdminAuth();

  const [identifier, setIdentifier] = useState(() => localStorage.getItem('bist_admin_remember') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('bist_admin_remember')));
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // MFA Challenge & Enrollment state
  const [verifiedFactors, setVerifiedFactors] = useState<VerifiedTotpFactor[]>([]);
  const [selectedFactorId, setSelectedFactorId] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [enrollFactorId, setEnrollFactorId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [showManualSecret, setShowManualSecret] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  const prepareChallenge = useCallback(async (factorId: string) => {
    if (!supabase || !factorId) return;
    setError('');
    const { data, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !data) {
      setError(chErr?.message || 'Unable to create MFA challenge. Please retry.');
      return;
    }
    setChallengeId(data.id);
    setInfo('Enter the 6-digit code from your authenticator app.');
  }, []);

  const startEnrollment = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');
    setInfo('');

    const { data: listData } = await supabase.auth.mfa.listFactors();
    const staleUnverified = (listData?.all ?? []).filter(
      (f) => f.factor_type === 'totp' && f.status !== 'verified'
    );
    for (const stale of staleUnverified) {
      await supabase.auth.mfa.unenroll({ factorId: stale.id });
    }

    const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `BIST Admin Authenticator (${new Date().toISOString().slice(0, 10)})`,
    });

    setLoading(false);
    if (enrollErr || !data) {
      setError(enrollErr?.message || 'Could not start TOTP enrollment.');
      return;
    }

    setEnrollFactorId(data.id);
    setQrCodeUrl(data.totp.qr_code);
    setManualSecret(data.totp.secret);
    setTotpCode('');
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !admin || !supabase) return;

    if (mfaStatus === 'needs_challenge') {
      supabase.auth.mfa.listFactors().then(({ data }) => {
        const verified = (data?.totp ?? []).filter((f) => f.status === 'verified');
        setVerifiedFactors(verified);
        if (verified.length > 0) {
          setSelectedFactorId(verified[0].id);
          prepareChallenge(verified[0].id);
        }
      });
    } else if (mfaStatus === 'needs_enrollment' && !enrollFactorId) {
      startEnrollment();
    }
  }, [isAuthenticated, admin, mfaStatus, enrollFactorId, prepareChallenge, startEnrollment]);

  if (isAuthenticated && admin && mfaStatus === 'aal2') {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase environment variables are not configured in admin-portal/.env.local.');
      return;
    }

    setLoading(true);
    let loginEmail = identifier.trim();
    if (!loginEmail.includes('@')) {
      const { data: resolved } = await supabase.rpc('resolve_admin_login_email', {
        p_identifier: loginEmail,
      });
      if (!resolved) {
        setLoading(false);
        setError('Invalid administrator credentials.');
        return;
      }
      loginEmail = resolved as string;
    }

    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (signInErr || !data.user) {
      setLoading(false);
      setError('Invalid administrator credentials.');
      return;
    }

    const { data: ap } = await supabase
      .from('admin_profiles')
      .select('id, account_status')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (!ap || ap.account_status !== 'active') {
      await supabase.auth.signOut();
      setLoading(false);
      setError('Access denied: Account is not an active administrator.');
      return;
    }

    if (rememberMe) {
      localStorage.setItem('bist_admin_remember', identifier.trim());
    } else {
      localStorage.removeItem('bist_admin_remember');
    }

    await supabase.rpc('record_admin_login');
    await refreshAdmin();
    setLoading(false);
  };

  const handleVerifyChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedFactorId) return;
    const cleanCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Enter a valid 6-digit authenticator code.');
      return;
    }

    setLoading(true);
    setError('');

    let activeChallengeId = challengeId;
    if (!activeChallengeId) {
      const { data: chData, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: selectedFactorId,
      });
      if (chErr || !chData) {
        setLoading(false);
        setError(chErr?.message || 'Challenge expired. Please request a new challenge.');
        return;
      }
      activeChallengeId = chData.id;
      setChallengeId(chData.id);
    }

    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId: selectedFactorId,
      challengeId: activeChallengeId,
      code: cleanCode,
    });

    if (verErr) {
      setLoading(false);
      setChallengeId('');
      setError('Invalid or expired verification code. Request a new challenge and try again.');
      return;
    }

    await supabase.auth.refreshSession();
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== 'aal2') {
      setLoading(false);
      setError('Session did not reach AAL2 assurance. Please try again.');
      return;
    }

    await supabase.rpc('record_admin_login');
    await refreshAdmin();
    setLoading(false);
    navigate('/dashboard', { replace: true });
  };

  const handleCompleteEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !enrollFactorId) return;
    const cleanCode = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Enter a valid 6-digit authenticator code.');
      return;
    }

    setLoading(true);
    setError('');
    const { error: verErr } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollFactorId,
      code: cleanCode,
    });

    if (verErr) {
      setLoading(false);
      setError('Invalid or expired verification code. Check your authenticator clock and retry.');
      return;
    }

    await supabase.auth.refreshSession();
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== 'aal2') {
      setLoading(false);
      setError('MFA verified, but AAL2 session refresh is pending. Please sign in again.');
      return;
    }

    await supabase.rpc('record_admin_login');
    await refreshAdmin();
    setManualSecret('');
    setQrCodeUrl('');
    setLoading(false);
    navigate('/dashboard', { replace: true });
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase || !identifier.includes('@')) {
      setError('Enter your verified administrator email address.');
      return;
    }
    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(identifier.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setLoading(false);
    if (resetErr) setError(resetErr.message);
    else setInfo('Password recovery link sent to your verified email.');
  };

  const showMfaStep = Boolean(isAuthenticated && admin && mfaStatus !== 'aal2' && mfaStatus !== 'loading');

  return (
    <div className="min-h-dvh bg-[#f7f7f8] flex flex-col justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-md space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c94c4c] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#141416]">
            BIST CAMPUS CONNECT – ADMINISTRATION
          </h1>
          <p className="text-xs font-medium text-[#71717a]">
            Restricted Super Admin & Institutional Governance Portal
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          {showMfaStep ? (
            mfaStatus === 'needs_challenge' ? (
              <form onSubmit={handleVerifyChallenge} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Two-Factor Verification (AAL2)</h2>
                  <p className="text-xs text-[#71717a] mt-0.5">
                    Signed in as <strong>{admin?.adminCode}</strong>. Verify your TOTP authenticator code to continue.
                  </p>
                </div>

                {verifiedFactors.length > 1 && (
                  <div className="space-y-1.5">
                    <label htmlFor="mfa-factor-select" className="text-xs font-semibold text-[#141416]">
                      Authenticator Factor
                    </label>
                    <select
                      id="mfa-factor-select"
                      value={selectedFactorId}
                      onChange={(e) => {
                        setSelectedFactorId(e.target.value);
                        prepareChallenge(e.target.value);
                      }}
                      className="h-11 w-full rounded-xl border border-[#d4d4d8] bg-white px-3 text-sm focus:border-[#c94c4c] focus:outline-none"
                    >
                      {verifiedFactors.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.friendly_name || 'Authenticator App'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="mfa-challenge-code" className="text-xs font-semibold text-[#141416]">
                    6-Digit Authenticator Code
                  </label>
                  <div className="relative flex items-center">
                    <KeyRound className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                    <input
                      id="mfa-challenge-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="h-11 w-full rounded-xl border border-[#d4d4d8] bg-white pl-10 pr-3 text-sm tracking-[0.25em] font-mono focus:border-[#c94c4c] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}
                {info && !error && <p className="text-xs text-[#4a4a52]">{info}</p>}

                <Button type="submit" size="lg" className="w-full" isLoading={loading}>
                  Verify MFA Code
                </Button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => prepareChallenge(selectedFactorId)}
                    disabled={loading || !selectedFactorId}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> New Challenge
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={signOut}>
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </Button>
                </div>

                <div className="rounded-xl bg-[#f7f7f8] border border-[#e4e4e7] p-3 text-[11px] text-[#4a4a52]">
                  Lost authenticator access? Contact the Super Admin or project owner to reset your MFA factor in Supabase Auth. No client-side bypass is permitted.
                </div>
              </form>
            ) : (
              <form onSubmit={handleCompleteEnrollment} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Enroll Two-Factor Authentication</h2>
                  <p className="text-xs text-[#71717a] mt-0.5">
                    Scan the QR code with Google Authenticator, 1Password, or Authy, then enter the 6-digit code.
                  </p>
                </div>

                {qrCodeUrl && (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-[#e4e4e7] bg-white p-4">
                    <img
                      src={qrCodeUrl}
                      alt="TOTP Authenticator Enrollment QR Code"
                      className="h-44 w-44 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setShowManualSecret((v) => !v)}
                      className="text-xs font-medium text-[#c94c4c] hover:underline cursor-pointer"
                    >
                      {showManualSecret ? 'Hide manual setup key' : 'Can’t scan? Show manual setup key'}
                    </button>
                    {showManualSecret && manualSecret && (
                      <code className="w-full break-all rounded-lg bg-[#f7f7f8] px-3 py-2 text-center text-[11px] font-mono select-all">
                        {manualSecret}
                      </code>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="mfa-enroll-code" className="text-xs font-semibold text-[#141416]">
                    6-Digit Verification Code
                  </label>
                  <div className="relative flex items-center">
                    <KeyRound className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                    <input
                      id="mfa-enroll-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="h-11 w-full rounded-xl border border-[#d4d4d8] bg-white pl-10 pr-3 text-sm tracking-[0.25em] font-mono focus:border-[#c94c4c] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" isLoading={loading} disabled={!enrollFactorId}>
                  Activate & Verify MFA
                </Button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button type="button" size="sm" variant="secondary" onClick={startEnrollment} disabled={loading}>
                    <RefreshCw className="h-3.5 w-3.5" /> Regenerate QR
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={signOut}>
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </Button>
                </div>

                <div className="rounded-xl bg-[#f7f7f8] border border-[#e4e4e7] p-3 text-[11px] text-[#4a4a52]">
                  Save your authenticator setup safely. If you lose device access later, a Super Admin or project owner must reset the factor in Supabase Auth.
                </div>
              </form>
            )
          ) : (
            <>
              <div>
                <h2 className="text-lg font-bold">
                  {forgotMode ? 'Administrator Password Recovery' : 'Administrator Sign In'}
                </h2>
                <p className="text-xs text-[#71717a] mt-0.5">
                  Authorized personnel only. All login attempts are audited.
                </p>
              </div>

              {!forgotMode ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="admin-identifier" className="text-xs font-semibold text-[#141416]">
                      Admin Email / Admin ID
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                      <input
                        id="admin-identifier"
                        type="text"
                        placeholder="superadmin@bistbhopal.ac.in or SUP-001"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className="h-11 w-full rounded-xl border border-[#d4d4d8] bg-white pl-10 pr-3 text-sm focus:border-[#c94c4c] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="admin-password" className="text-xs font-semibold text-[#141416]">
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                      <input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-11 w-full rounded-xl border border-[#d4d4d8] bg-white pl-10 pr-10 text-sm focus:border-[#c94c4c] focus:outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 text-[#71717a] hover:text-[#141416] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-2 text-[#4a4a52] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="accent-[#c94c4c]"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                        setError('');
                      }}
                      className="font-medium text-[#c94c4c] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {error && (
                    <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  <Button type="submit" size="lg" className="w-full" isLoading={loading}>
                    Sign In to Admin Portal
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="admin-recovery-email" className="text-xs font-semibold">
                      Verified Admin Email
                    </label>
                    <input
                      id="admin-recovery-email"
                      type="email"
                      placeholder="admin@bistbhopal.ac.in"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm focus:border-[#c94c4c] focus:outline-none"
                      required
                    />
                  </div>
                  {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                  {info && <p className="text-xs text-emerald-700">{info}</p>}
                  <div className="flex gap-2">
                    <Button type="button" variant="secondary" onClick={() => setForgotMode(false)}>
                      Back
                    </Button>
                    <Button type="submit" className="flex-1" isLoading={loading}>
                      Send Recovery Link
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
