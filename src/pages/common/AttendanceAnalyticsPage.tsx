import { useEffect, useState } from 'react';
import { AlertTriangle, BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ProgressBar, Skeleton } from '@/components/ui/Progress';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

interface SubjectAnalytic {
  code: string;
  name: string;
  department: string;
  semester: number;
  attended: number;
  total: number;
  percentage: number;
}

export function AttendanceAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<SubjectAnalytic[]>([]);
  const [monthly, setMonthly] = useState<Array<{ month: string; pct: number }>>([]);
  const [lowAlerts, setLowAlerts] = useState<
    Array<{ enrollment: string; name: string; subjectCode: string; pct: number }>
  >([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('attendance_records')
        .select(
          `
          status,
          students ( enrollment_number, full_name ),
          attendance_sessions (
            session_date,
            subjects (
              code, name,
              semesters ( number ),
              branches ( departments ( name ) )
            )
          )
        `
        );

      if (!active) return;

      const subjMap = new Map<string, SubjectAnalytic>();
      const monthMap = new Map<string, { attended: number; total: number }>();
      const studentSubjMap = new Map<
        string,
        { enrollment: string; name: string; subjectCode: string; attended: number; total: number }
      >();

      for (const r of data ?? []) {
        const sess = Array.isArray(r.attendance_sessions)
          ? r.attendance_sessions[0]
          : r.attendance_sessions;
        const st = Array.isArray(r.students) ? r.students[0] : r.students;
        if (!sess) continue;
        const subj = Array.isArray(sess.subjects) ? sess.subjects[0] : sess.subjects;
        if (!subj) continue;
        const sem = Array.isArray(subj.semesters) ? subj.semesters[0] : subj.semesters;
        const br = Array.isArray(subj.branches) ? subj.branches[0] : subj.branches;
        const dept = br?.departments
          ? Array.isArray(br.departments)
            ? br.departments[0]
            : br.departments
          : null;

        const isAtt = r.status === 'present' || r.status === 'late';

        const cur = subjMap.get(subj.code) ?? {
          code: subj.code,
          name: subj.name,
          department: dept?.name ?? 'Department',
          semester: sem?.number ?? 1,
          attended: 0,
          total: 0,
          percentage: 0,
        };
        cur.total += 1;
        if (isAtt) cur.attended += 1;
        cur.percentage = Math.round((cur.attended / cur.total) * 100);
        subjMap.set(subj.code, cur);

        const mKey = sess.session_date.slice(0, 7);
        const mCur = monthMap.get(mKey) ?? { attended: 0, total: 0 };
        mCur.total += 1;
        if (isAtt) mCur.attended += 1;
        monthMap.set(mKey, mCur);

        if (st) {
          const ssKey = `${st.enrollment_number}:${subj.code}`;
          const ssCur = studentSubjMap.get(ssKey) ?? {
            enrollment: st.enrollment_number,
            name: st.full_name,
            subjectCode: subj.code,
            attended: 0,
            total: 0,
          };
          ssCur.total += 1;
          if (isAtt) ssCur.attended += 1;
          studentSubjMap.set(ssKey, ssCur);
        }
      }

      setSubjects(Array.from(subjMap.values()));
      setMonthly(
        Array.from(monthMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, v]) => ({
            month,
            pct: Math.round((v.attended / v.total) * 100),
          }))
      );
      setLowAlerts(
        Array.from(studentSubjMap.values())
          .map((x) => ({
            enrollment: x.enrollment,
            name: x.name,
            subjectCode: x.subjectCode,
            pct: Math.round((x.attended / x.total) * 100),
          }))
          .filter((x) => x.pct < 75)
      );
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Advanced Attendance Analytics"
        subtitle="Department-wise, subject-wise, monthly trends, and low-attendance alerts (< 75%)"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Subject & Department Breakdown</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {subjects.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No authorized attendance records available yet.
              </p>
            ) : (
              subjects.map((s) => (
                <div key={s.code} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">
                      {s.code} • {s.name} ({s.department} • Sem {s.semester})
                    </span>
                    <span className="font-bold">{s.percentage}%</span>
                  </div>
                  <ProgressBar value={s.percentage} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Monthly Attendance Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No monthly trend data yet.</p>
            ) : (
              <div className="flex items-end gap-3 h-44 pt-4">
                {monthly.map((m) => (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-xs font-semibold">{m.pct}%</span>
                    <div className="w-full max-w-[40px] rounded-t-xl bg-[var(--bg-subtle)] h-28 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-xl bg-[var(--color-primary)]"
                        style={{ height: `${m.pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">{m.month}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" />
            <CardTitle>Low Attendance Alerts (&lt; 75%)</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {lowAlerts.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No students currently below the 75% threshold in recorded sessions.
            </p>
          ) : (
            lowAlerts.map((a, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs"
              >
                <div>
                  <span className="font-semibold">{a.name}</span> ({a.enrollment}) •{' '}
                  <span className="text-[var(--color-primary)] font-medium">{a.subjectCode}</span>
                </div>
                <Badge variant="warning">{a.pct}%</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
