import { useEffect, useState } from 'react';
import { Badge, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<Array<{ id: string; actor_email: string | null; action: string; target_type: string | null; status: string; created_at: string }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('admin_activity_logs')
      .select('id, actor_email, action, target_type, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => setLogs(data ?? []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Logs & Security Monitoring</h1>
        <p className="text-sm text-[#71717a]">Immutable administrative and security event log</p>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-default)] bg-[#f7f7f8] uppercase text-[#71717a]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 text-[#71717a]">{new Date(l.created_at).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3 font-medium">{l.actor_email || 'system'}</td>
                <td className="px-4 py-3 font-semibold">{l.action}</td>
                <td className="px-4 py-3 text-[#71717a]">{l.target_type || '—'}</td>
                <td className="px-4 py-3">
                  <Badge variant={l.status === 'success' ? 'success' : 'danger'}>{l.status}</Badge>
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[#71717a]">No audit events recorded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
