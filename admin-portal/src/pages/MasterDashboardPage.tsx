import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  Clock,
  FileText,
  GraduationCap,
  Megaphone,
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

interface DashboardMetrics {
  totalStudents: number;
  verifiedStudents: number;
  pendingStudents: number;
  totalFaculty: number;
  activeFaculty: number;
  departments: number;
  branches: number;
  subjects: number;
  notices: number;
  materials: number;
  attendanceSessions: number;
  pendingAdminApprovals: number;
}

const EMPTY_METRICS: DashboardMetrics = {
  totalStudents: 0,
  verifiedStudents: 0,
  pendingStudents: 0,
  totalFaculty: 0,
  activeFaculty: 0,
  departments: 0,
  branches: 0,
  subjects: 0,
  notices: 0,
  materials: 0,
  attendanceSessions: 0,
  pendingAdminApprovals: 0,
};

export function MasterDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS);
  const [branchChart, setBranchChart] = useState<Array<{ name: string; students: number }>>([]);
  const [semesterChart, setSemesterChart] = useState<Array<{ name: string; students: number }>>([]);
  const [recentLogs, setRecentLogs] = useState<
    Array<{ id: string; action: string; actor_email: string | null; status: string; created_at: string }>
  >([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      const [
        studs,
        facs,
        depts,
        brs,
        subjs,
        nots,
        mats,
        attSess,
        pendFaculty,
        pendReqs,
        logs,
      ] = await Promise.all([
        supabase.from('students').select('id, user_id, branches ( code ), semesters ( number )'),
        supabase.from('faculty').select('id, approval_status'),
        supabase.from('departments').select('id', { count: 'exact', head: true }),
        supabase.from('branches').select('id', { count: 'exact', head: true }),
        supabase.from('subjects').select('id', { count: 'exact', head: true }),
        supabase.from('notices').select('id', { count: 'exact', head: true }),
        supabase.from('study_materials').select('id', { count: 'exact', head: true }),
        supabase.from('attendance_sessions').select('id', { count: 'exact', head: true }),
        supabase.from('faculty').select('id', { count: 'exact', head: true }).eq('approval_status', 'pending'),
        supabase.from('registration_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('admin_activity_logs').select('id, action, actor_email, status, created_at').order('created_at', { ascending: false }).limit(8),
      ]);

      if (!active) return;

      const sRows = studs.data ?? [];
      const fRows = facs.data ?? [];

      const bMap = new Map<string, number>();
      const semMap = new Map<string, number>();

      for (const s of sRows) {
        const br = Array.isArray(s.branches) ? s.branches[0] : s.branches;
        const sem = Array.isArray(s.semesters) ? s.semesters[0] : s.semesters;
        const bKey = br?.code || 'Unassigned';
        const sKey = sem?.number ? `Sem ${sem.number}` : 'Unassigned';
        bMap.set(bKey, (bMap.get(bKey) ?? 0) + 1);
        semMap.set(sKey, (semMap.get(sKey) ?? 0) + 1);
      }

      setMetrics({
        totalStudents: sRows.length,
        verifiedStudents: sRows.filter((s) => Boolean(s.user_id)).length,
        pendingStudents: sRows.filter((s) => !s.user_id).length,
        totalFaculty: fRows.length,
        activeFaculty: fRows.filter((f) => f.approval_status === 'approved').length,
        departments: depts.count ?? 0,
        branches: brs.count ?? 0,
        subjects: subjs.count ?? 0,
        notices: nots.count ?? 0,
        materials: mats.count ?? 0,
        attendanceSessions: attSess.count ?? 0,
        pendingAdminApprovals: (pendFaculty.count ?? 0) + (pendReqs.count ?? 0),
      });

      setBranchChart(Array.from(bMap.entries()).map(([name, students]) => ({ name, students })));
      setSemesterChart(
        Array.from(semMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, students]) => ({ name, students }))
      );
      setRecentLogs(logs.data ?? []);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const kpis = [
    { label: 'Total Students', value: metrics.totalStudents, icon: <Users className="h-4 w-4" /> },
    { label: 'Verified Students', value: metrics.verifiedStudents, icon: <GraduationCap className="h-4 w-4" /> },
    { label: 'Pending Student Reg.', value: metrics.pendingStudents, icon: <Clock className="h-4 w-4" /> },
    { label: 'Total Faculty', value: metrics.totalFaculty, icon: <UserCheck className="h-4 w-4" /> },
    { label: 'Active Faculty', value: metrics.activeFaculty, icon: <UserCheck className="h-4 w-4" /> },
    { label: 'Departments', value: metrics.departments, icon: <Building2 className="h-4 w-4" /> },
    { label: 'Branches', value: metrics.branches, icon: <Building2 className="h-4 w-4" /> },
    { label: 'Subjects', value: metrics.subjects, icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Published Notices', value: metrics.notices, icon: <Megaphone className="h-4 w-4" /> },
    { label: 'Study Materials', value: metrics.materials, icon: <FileText className="h-4 w-4" /> },
    { label: 'Attendance Sessions', value: metrics.attendanceSessions, icon: <CalendarCheck className="h-4 w-4" /> },
    { label: 'Pending Approvals', value: metrics.pendingAdminApprovals, icon: <Clock className="h-4 w-4" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Master Control Dashboard</h1>
        <p className="text-sm text-[#71717a]">
          Live institutional metrics synchronized directly from PostgreSQL
        </p>
      </div>

      {/* 12 Live KPI Cards */}
      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} interactive className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
                  {k.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#141416]">
                  {loading ? '—' : k.value}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[rgba(201,76,76,0.1)] text-[#c94c4c]">
                {k.icon}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Recharts Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold">Branch-Wise Student Distribution</h3>
          <div className="h-64">
            {branchChart.length === 0 ? (
              <p className="text-xs text-[#71717a]">No branch distribution data in database yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ececf0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#c94c4c" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold">Semester-Wise Student Distribution</h3>
          <div className="h-64">
            {semesterChart.length === 0 ? (
              <p className="text-xs text-[#71717a]">No semester distribution data in database yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={semesterChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ececf0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#141416" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Administrative Activities */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-bold">Recent Administrative Activity</h3>
        {recentLogs.length === 0 ? (
          <p className="text-xs text-[#71717a]">No administrative audit events recorded yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentLogs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold">{l.action}</span>
                  <span className="text-[#71717a]"> • {l.actor_email || 'system'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={l.status === 'success' ? 'success' : 'danger'}>{l.status}</Badge>
                  <span className="text-[#71717a]">{new Date(l.created_at).toLocaleString('en-IN')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </motion.div>
  );
}
