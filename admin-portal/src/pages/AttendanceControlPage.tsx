import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Printer } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function AttendanceControlPage() {
  const [sessions, setSessions] = useState<Array<{ id: string; session_date: string; section: string; subjectCode: string; present: number; total: number }>>([]);
  const [lowStudents, setLowStudents] = useState<Array<{ enrollment: string; name: string; pct: number }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('attendance_sessions')
      .select('id, session_date, section, subjects ( code ), attendance_records ( status, students ( enrollment_number, full_name ) )')
      .order('session_date', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        const sessList: typeof sessions = [];
        const studentStats = new Map<string, { enrollment: string; name: string; att: number; tot: number }>();

        for (const s of data ?? []) {
          const subj = Array.isArray(s.subjects) ? s.subjects[0] : s.subjects;
          const recs = Array.isArray(s.attendance_records) ? s.attendance_records : [];
          let present = 0;
          for (const r of recs) {
            const isAtt = r.status === 'present' || r.status === 'late';
            if (isAtt) present += 1;
            const st = Array.isArray(r.students) ? r.students[0] : r.students;
            if (st) {
              const cur = studentStats.get(st.enrollment_number) ?? {
                enrollment: st.enrollment_number,
                name: st.full_name,
                att: 0,
                tot: 0,
              };
              cur.tot += 1;
              if (isAtt) cur.att += 1;
              studentStats.set(st.enrollment_number, cur);
            }
          }
          sessList.push({
            id: s.id,
            session_date: s.session_date,
            section: s.section,
            subjectCode: subj?.code ?? '',
            present,
            total: recs.length,
          });
        }
        setSessions(sessList);
        setLowStudents(
          Array.from(studentStats.values())
            .map((x) => ({
              enrollment: x.enrollment,
              name: x.name,
              pct: x.tot > 0 ? Math.round((x.att / x.tot) * 100) : 0,
            }))
            .filter((x) => x.pct < 75)
        );
      });
  }, []);

  const exportCsv = () => {
    const header = 'date,subject,section,present,total\n';
    const body = sessions.map((s) => `${s.session_date},${s.subjectCode},${s.section},${s.present},${s.total}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bist-admin-attendance-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Attendance Control Center</h1>
          <p className="text-sm text-[#71717a]">Cross-branch attendance oversight, low-attendance alerts, and audited reports</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print PDF</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <h3 className="text-sm font-bold">Recent Session Attendance</h3>
          <div className="h-64">
            {sessions.length === 0 ? (
              <p className="text-xs text-[#71717a]">No attendance sessions recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sessions.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ececf0" />
                  <XAxis dataKey="subjectCode" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="present" fill="#c94c4c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-3">
          <h3 className="text-sm font-bold">Low Attendance Students (&lt; 75%)</h3>
          {lowStudents.length === 0 ? (
            <p className="text-xs text-[#71717a]">No low-attendance alerts in recorded sessions.</p>
          ) : (
            lowStudents.map((st) => (
              <div key={st.enrollment} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <div>
                  <p className="font-semibold">{st.name}</p>
                  <p className="text-[#71717a]">{st.enrollment}</p>
                </div>
                <Badge variant="danger">{st.pct}%</Badge>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
