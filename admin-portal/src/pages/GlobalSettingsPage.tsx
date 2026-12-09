import React, { useEffect, useState } from 'react';
import { Save, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { useAdminAuth } from '@/hooks/useAdminAuth';

interface FeatureFlagRow {
  key: string;
  enabled: boolean;
  description: string;
}

export function GlobalSettingsPage() {
  const { admin } = useAdminAuth();
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [banner, setBanner] = useState('');
  const [currentSem, setCurrentSem] = useState(5);
  const [flags, setFlags] = useState<FeatureFlagRow[]>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [{ data: sys }, { data: flg }] = await Promise.all([
      supabase.from('system_settings').select('*').eq('id', 'global').single(),
      supabase.from('feature_flags').select('*').order('key'),
    ]);
    if (sys) {
      setMaintenanceMode(Boolean(sys.maintenance_mode));
      setBanner(sys.announcement_banner || '');
      setCurrentSem(sys.current_semester_number || 5);
    }
    setFlags((flg as FeatureFlagRow[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !admin) return;
    const { error } = await supabase
      .from('system_settings')
      .update({
        maintenance_mode: maintenanceMode,
        announcement_banner: banner,
        current_semester_number: currentSem,
        updated_by: admin.id,
      })
      .eq('id', 'global');
    setMsg(error ? error.message : 'Global system settings updated.');
  };

  const toggleFlag = async (flag: FeatureFlagRow) => {
    if (!supabase || !admin) return;
    const next = !flag.enabled;
    const { error } = await supabase
      .from('feature_flags')
      .update({ enabled: next, updated_by: admin.id })
      .eq('key', flag.key);
    if (!error) {
      setFlags((prev) => prev.map((f) => (f.key === flag.key ? { ...f, enabled: next } : f)));
      setMsg(`Feature "${flag.key}" ${next ? 'enabled' : 'disabled'} at database RLS level.`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global Application Settings & Controls</h1>
        <p className="text-sm text-[#71717a]">
          Server-enforced feature availability, maintenance mode, and academic configuration
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h3 className="text-sm font-bold">System Configuration</h3>
          <form onSubmit={saveSystemSettings} className="space-y-4">
            <label className="flex items-center justify-between rounded-xl border border-[var(--border-default)] p-3 cursor-pointer">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#c94c4c]" />
                <span className="text-sm font-medium">Maintenance Mode</span>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="h-4 w-4 accent-[#c94c4c]"
              />
            </label>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Global Announcement Banner</label>
              <input
                type="text"
                value={banner}
                onChange={(e) => setBanner(e.target.value)}
                placeholder="Optional campus-wide announcement banner..."
                className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Active Semester</label>
              <select
                value={currentSem}
                onChange={(e) => setCurrentSem(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>Semester {n}</option>
                ))}
              </select>
            </div>

            <Button type="submit" className="w-full">
              <Save className="h-4 w-4" /> Save Global Settings
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold">Feature Availability (RLS Enforced)</h3>
          <p className="text-xs text-[#71717a]">
            Disabling a feature here blocks the corresponding database write operations immediately.
          </p>
          <div className="space-y-2.5">
            {flags.map((flag) => (
              <div
                key={flag.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{flag.key}</span>
                    <Badge variant={flag.enabled ? 'success' : 'danger'}>
                      {flag.enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#71717a] mt-0.5">{flag.description}</p>
                </div>
                <Button
                  size="sm"
                  variant={flag.enabled ? 'danger' : 'secondary'}
                  onClick={() => toggleFlag(flag)}
                >
                  {flag.enabled ? 'Disable' : 'Enable'}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
