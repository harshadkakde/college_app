import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { useAdminAuth } from '@/hooks/useAdminAuth';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshAdmin } = useAdminAuth();
  const [identifier, setIdentifier] = useState(() => localStorage.getItem('bist_admin_remember') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('bist_admin_remember')));
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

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
                <label className="text-xs font-semibold text-[#141416]">Admin Email / Admin ID</label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                  <input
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
                <label className="text-xs font-semibold text-[#141416]">Password</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
                  <input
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
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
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
                <label className="text-xs font-semibold">Verified Admin Email</label>
                <input
                  type="email"
                  placeholder="admin@bistbhopal.ac.in"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm focus:border-[#c94c4c] focus:outline-none"
                  required
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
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
        </Card>
      </motion.div>
    </div>
  );
}
