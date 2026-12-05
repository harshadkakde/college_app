import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { adminService, type AdminActivityLogRow } from '@/services/adminService';

export function AdminStudentsPage() {
  const [rows, setRows] = useState<Array<{ id: string; enrollment_number: string; full_name: string; institutional_email: string; section: string }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('students')
      .select('id, enrollment_number, full_name, institutional_email, section')
      .order('enrollment_number')
      .limit(50)
      .then(({ data }) => setRows(data ?? []));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Student Management" subtitle="Master roster and verified student enrollments" />
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-default)] bg-[var(--bg-surface-elevated)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Enrollment</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Institutional Email</th>
                <th className="px-5 py-3">Section</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-3 font-semibold text-[var(--color-primary)]">{r.enrollment_number}</td>
                  <td className="px-5 py-3">{r.full_name}</td>
                  <td className="px-5 py-3 text-[var(--text-secondary)]">{r.institutional_email}</td>
                  <td className="px-5 py-3">{r.section}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-[var(--text-muted)]">
                    No student records loaded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function AdminFacultyPage() {
  const [rows, setRows] = useState<Array<{ id: string; faculty_id: string; full_name: string; institutional_email: string; designation: string; approval_status: string }>>([]);

  const load = () => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('faculty')
      .select('id, faculty_id, full_name, institutional_email, designation, approval_status')
      .order('created_at', { ascending: false })
      .then(({ data }) => setRows(data ?? []));
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id: string, decision: 'approved' | 'rejected') => {
    if (!supabase) return;
    await supabase.rpc('admin_review_faculty', { p_faculty_uuid: id, p_decision: decision });
    load();
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Faculty Management & Approvals" subtitle="Review pending faculty registrations and institutional IDs" />
      <Card>
        <CardContent className="space-y-3 p-5">
          {rows.map((f) => (
            <div key={f.id} className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{f.faculty_id}</Badge>
                  <Badge variant={f.approval_status === 'approved' ? 'success' : f.approval_status === 'pending' ? 'warning' : 'danger'}>
                    {f.approval_status}
                  </Badge>
                </div>
                <p className="mt-1 font-semibold">{f.full_name} • {f.designation}</p>
                <p className="text-xs text-[var(--text-muted)]">{f.institutional_email}</p>
              </div>
              {f.approval_status === 'pending' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => review(f.id, 'approved')}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => review(f.id, 'rejected')}>
                    <X className="h-4 w-4" /> Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm text-[var(--text-muted)]">No faculty records found.</p>}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function AdminDepartmentsPage() {
  const [depts, setDepts] = useState<Array<{ id: string; code: string; name: string; hod_name: string | null }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.from('departments').select('id, code, name, hod_name').order('code').then(({ data }) => setDepts(data ?? []));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Departments & Branches" subtitle="Institutional academic units and HOD assignments" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {depts.map((d) => (
          <Card key={d.id}>
            <CardContent className="p-5 space-y-2">
              <Badge variant="primary">{d.code}</Badge>
              <h3 className="font-semibold">{d.name}</h3>
              <p className="text-xs text-[var(--text-muted)]">HOD: {d.hod_name || 'Unassigned'}</p>
            </CardContent>
          </Card>
        ))}
        {depts.length === 0 && (
          <Card className="sm:col-span-2">
            <CardContent className="p-6 text-sm text-[var(--text-muted)]">No departments loaded.</CardContent>
          </Card>
        )}
      </div>
    </PageTransition>
  );
}

export function AdminSessionsPage() {
  const [sessions, setSessions] = useState<Array<{ id: string; label: string; start_date: string; end_date: string; is_current: boolean }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.from('academic_sessions').select('*').order('start_date', { ascending: false }).then(({ data }) => setSessions(data ?? []));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Academic Sessions & Semesters" subtitle="Manage active academic calendars and semester terms" />
      <Card>
        <CardContent className="p-5 space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-4">
              <div>
                <p className="font-semibold">{s.label}</p>
                <p className="text-xs text-[var(--text-muted)]">{s.start_date} to {s.end_date}</p>
              </div>
              <Badge variant={s.is_current ? 'success' : 'neutral'}>{s.is_current ? 'Current' : 'Archived'}</Badge>
            </div>
          ))}
          {sessions.length === 0 && <p className="text-sm text-[var(--text-muted)]">No academic sessions loaded.</p>}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export { AttendanceAnalyticsPage as AdminAttendancePage } from '@/pages/common/AttendanceAnalyticsPage';

export function AdminNoticesPage() {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [msg, setMsg] = useState('');

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from('notices').insert({
      title,
      summary,
      body: summary,
      category: 'Academic',
      target_role: 'all',
      is_pinned: true,
      published_by: user.id,
    });
    setMsg(error ? error.message : 'Institution-wide notice published.');
    if (!error) {
      setTitle('');
      setSummary('');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="College-Wide Notices" subtitle="Broadcast official institutional notices across BIST Bhopal" />
      <Card>
        <CardContent className="p-5">
          <form onSubmit={publish} className="space-y-3 max-w-lg">
            <input
              type="text"
              placeholder="Notice headline"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
              required
            />
            <textarea
              rows={3}
              placeholder="Notice details..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 text-sm"
              required
            />
            {msg && <p className="text-xs text-[var(--color-primary)]">{msg}</p>}
            <Button type="submit" size="sm">Publish Institution Notice</Button>
          </form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AdminActivityLogRow[]>([]);

  useEffect(() => {
    adminService.listActivityLogs().then(setLogs);
  }, []);

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Administrator & Security Audit Logs" subtitle="Immutable trail of invitations, logins, rejections, and role changes" />
      <Card>
        <CardHeader>
          <CardTitle>Recent Security Events ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {logs.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No activity logs recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="rounded-xl border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold">{l.action}</span>
                  <span className="text-[var(--text-muted)]"> • {l.actorEmail || 'system'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={l.status === 'success' ? 'success' : 'danger'}>{l.status}</Badge>
                  <span className="text-[var(--text-muted)]">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
