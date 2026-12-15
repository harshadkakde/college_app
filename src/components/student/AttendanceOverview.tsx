import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { ProgressBar } from '@/components/ui/Progress';
import type { SubjectAttendanceSummary } from '@/services/studentService';

interface AttendanceOverviewProps {
  overallPercentage: number;
  attendedClasses: number;
  totalClasses: number;
  bySubject: SubjectAttendanceSummary[];
}

export function AttendanceOverview({
  overallPercentage,
  attendedClasses,
  totalClasses,
  bySubject,
}: AttendanceOverviewProps) {
  const clamped = Math.max(0, Math.min(100, overallPercentage));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const isHealthy = clamped >= 75;

  return (
    <section className="rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 sm:p-6 shadow-[var(--card-shadow)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
            Attendance Progress
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            75% minimum institutional target across subjects
          </p>
        </div>
        <Link
          to="/student/attendance"
          className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-soft-hover)]"
        >
          Tracker <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        {/* Circular Progress Ring */}
        <div className="flex items-center gap-4 sm:flex-col sm:justify-center rounded-2xl bg-[var(--bg-surface-elevated)] p-4 border border-[var(--border-subtle)]">
          <div className="relative flex h-24 w-24 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[var(--text-primary)]">{clamped}%</span>
            </div>
          </div>

          <div className="space-y-1 sm:text-center">
            <div className="inline-flex items-center gap-1 text-xs font-semibold">
              {isHealthy ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" />
                  <span className="text-[var(--status-success)]">On Track</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-[var(--status-warning)]" />
                  <span className="text-[var(--status-warning)]">Needs Attention</span>
                </>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {attendedClasses} / {totalClasses} classes
            </p>
          </div>
        </div>

        {/* Subject-wise bars */}
        <div className="space-y-3.5 min-w-0">
          {bySubject.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-default)] p-4 text-sm text-[var(--text-muted)]">
              No attendance sessions recorded yet for your enrolled subjects.
            </div>
          ) : (
            bySubject.slice(0, 4).map((subj) => (
              <div key={subj.subjectId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    <span className="font-semibold text-[var(--color-primary)]">
                      {subj.subjectCode}
                    </span>{' '}
                    · {subj.subjectName}
                  </span>
                  <span className="shrink-0 font-semibold text-[var(--text-primary)]">
                    {subj.percentage}%
                  </span>
                </div>
                <ProgressBar value={subj.percentage} />
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
