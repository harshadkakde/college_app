import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarCheck, CheckCircle2, Info } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ProgressBar, Skeleton } from '@/components/ui/Progress';
import {
  studentService,
  type AttendanceRecordRow,
  type MonthlyAttendancePoint,
  type SubjectAttendanceSummary,
} from '@/services/studentService';
import { cn } from '@/utils/cn';

export function StudentAttendancePage() {
  const [loading, setLoading] = useState(true);
  const [overall, setOverall] = useState({
    total: 0,
    attended: 0,
    missed: 0,
    approvedLeaves: 0,
    percentage: 0,
  });
  const [bySubject, setBySubject] = useState<SubjectAttendanceSummary[]>([]);
  const [monthly, setMonthly] = useState<MonthlyAttendancePoint[]>([]);
  const [records, setRecords] = useState<AttendanceRecordRow[]>([]);

  useEffect(() => {
    let active = true;
    studentService.getAttendanceData().then((res) => {
      if (!active) return;
      setOverall(res.overall);
      setBySubject(res.bySubject);
      setMonthly(res.monthly);
      setRecords(res.records);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-60" />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Attendance Tracker"
        subtitle="Real-time attendance computed from faculty-recorded sessions"
      />

      {/* Overall Card */}
      <Card>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <CalendarCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Overall Attendance
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{overall.percentage}%</span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    ({overall.attended} attended / {overall.total} total)
                  </span>
                </div>
              </div>
            </div>
            <Badge variant={overall.percentage >= 75 ? 'success' : 'warning'} className="w-fit px-3 py-1">
              {overall.percentage >= 75 ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Eligible (&gt;= 75%)
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" /> Below 75% Threshold
                </>
              )}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border-subtle)] text-center">
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Total Classes</p>
              <p className="text-lg font-bold">{overall.total}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Attended</p>
              <p className="text-lg font-bold text-[var(--status-success)]">{overall.attended}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Missed</p>
              <p className="text-lg font-bold text-[var(--status-danger)]">{overall.missed}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Approved Leave</p>
              <p className="text-lg font-bold text-[var(--status-info)]">{overall.approvedLeaves}</p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
            <span>
              <strong>Policy:</strong> Attendance % = <code>(Present + Late) / Total Recorded Classes</code>.
              Approved medical/duty leaves are included in Total Classes and tracked separately above
              for RGPV condonation review.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Subject-wise Breakdown */}
      <div className="grid gap-4 sm:grid-cols-2">
        {bySubject.length === 0 ? (
          <Card className="sm:col-span-2">
            <CardContent className="p-6 text-sm text-[var(--text-muted)]">
              No attendance records available yet.
            </CardContent>
          </Card>
        ) : (
          bySubject.map((subj) => (
            <Card key={subj.subjectId}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="primary">{subj.subjectCode}</Badge>
                    <h3 className="mt-2 text-base font-semibold">{subj.subjectName}</h3>
                  </div>
                  <span className="text-xl font-bold">{subj.percentage}%</span>
                </div>
                <ProgressBar value={subj.percentage} />
                <div className="flex flex-wrap justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>Attended: {subj.attendedClasses}/{subj.totalClasses}</span>
                  <span>Missed: {subj.missedClasses}</span>
                  <span>Leave: {subj.approvedLeaves}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Monthly Visual Chart & Attendance Calendar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Monthly Attendance Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No monthly history yet.</p>
            ) : (
              <div className="flex items-end gap-4 h-44 pt-4">
                {monthly.map((m) => (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-xs font-semibold">{m.percentage}%</span>
                    <div className="w-full max-w-[44px] rounded-t-xl bg-[var(--bg-subtle)] h-28 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-xl bg-[var(--color-primary)] transition-all duration-500"
                        style={{ height: `${m.percentage}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">{m.month}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Recent Attendance Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No recent class sessions logged.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {records.slice(0, 12).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--color-primary)]">
                        {r.subjectCode}
                      </span>
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          r.status === 'present' || r.status === 'late'
                            ? 'bg-[var(--status-success)]'
                            : r.status === 'approved_leave'
                            ? 'bg-[var(--status-info)]'
                            : 'bg-[var(--status-danger)]'
                        )}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">{r.sessionDate}</p>
                    <p className="capitalize font-medium">{r.status.replace('_', ' ')}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
