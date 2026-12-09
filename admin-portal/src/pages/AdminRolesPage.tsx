import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

const ROLE_PRESETS = [
  { key: 'academic_admin', label: 'Academic Admin' },
  { key: 'attendance_admin', label: 'Attendance Admin' },
  { key: 'content_admin', label: 'Content Admin' },
  { key: 'finance_admin', label: 'Finance Admin' },
] as const;

export function AdminRolesPage() {
  const [admins, setAdmins] = useState<Array<{ id: string; user_id: string; admin_code: string; full_name: string; verified_email: string; is_super_admin: boolean; account_status: string; perms: string[] }>>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('admin_profiles')
      .select('id, user_id, admin_code, full_name, verified_email, is_super_admin, account_status, admin_permissions ( permission_key )')
      .order('created_at');

    setAdmins(
      (data ?? []).map((a) => ({
        id: a.id,
        user_id: a.user_id,
        admin_code: a.admin_code,
        full_name: a.full_name,
        verified_email: a.verified_email,
        is_super_admin: a.is_super_admin,
        account_status: a.account_status,
        perms: Array.isArray(a.admin_permissions)
          ? a.admin_permissions.map((p: { permission_key: string }) => p.permission_key)
          : [],
      }))
    );
  };

  useEffect(() => {
    load();
  }, []);

  const togglePermission = async (adminRow: (typeof admins)[number], permKey: string) => {
    if (!supabase) return;
    const next = adminRow.perms.includes(permKey)
      ? adminRow.perms.filter((p) => p !== permKey)
      : [...adminRow.perms, permKey];

    const { error } = await supabase.rpc('super_admin_update_permissions', {
      p_admin_id: adminRow.id,
      p_permissions: next,
    });
    setMsg(error ? error.message : `Updated permissions for ${adminRow.full_name}.`);
    await load();
  };

  const toggleStatus = async (adminRow: (typeof admins)[number]) => {
    if (!supabase) return;
    const next = adminRow.account_status === 'active' ? 'deactivated' : 'active';
    await supabase.rpc('super_admin_set_admin_status', {
      p_admin_id: adminRow.id,
      p_status: next,
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Administrator Roles & Permissions</h1>
        <p className="text-sm text-[#71717a]">Super Admin control over Academic, Attendance, Content, and Finance Admins</p>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{msg}</div>}

      <div className="space-y-3">
        {admins.map((a) => (
          <Card key={a.id} className="p-5 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#c94c4c]" />
                  <span className="font-bold text-sm">{a.full_name}</span>
                  <Badge variant={a.is_super_admin ? 'primary' : 'neutral'}>
                    {a.is_super_admin ? 'SUPER ADMIN' : a.admin_code}
                  </Badge>
                  <Badge variant={a.account_status === 'active' ? 'success' : 'danger'}>{a.account_status}</Badge>
                </div>
                <p className="text-xs text-[#71717a]">{a.verified_email}</p>
              </div>
              {!a.is_super_admin && (
                <Button size="sm" variant={a.account_status === 'active' ? 'danger' : 'secondary'} onClick={() => toggleStatus(a)}>
                  {a.account_status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              )}
            </div>

            {!a.is_super_admin && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ROLE_PRESETS.map((rp) => {
                  const active = a.perms.includes(rp.key);
                  return (
                    <button
                      key={rp.key}
                      type="button"
                      onClick={() => togglePermission(a, rp.key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-[rgba(201,76,76,0.1)] text-[#c94c4c] border-[#c94c4c]'
                          : 'bg-[#f7f7f8] text-[#4a4a52] border-[var(--border-default)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {rp.label}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
