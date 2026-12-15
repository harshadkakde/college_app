import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { FacultyAllocation } from '@/services/facultyService';

interface ClassOverviewProps {
  allocations: FacultyAllocation[];
}

export function ClassOverview({ allocations }: ClassOverviewProps) {
  return (
    <section className="rounded-xl border border-[var(--border-default)] bg-[var(--card-bg)] shadow-xs overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Assigned Classes & Subjects
          </h2>
        </div>
        <Link
          to="/faculty/students"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
        >
          View Roster <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {allocations.length === 0 ? (
        <div className="p-6 text-sm text-[var(--text-muted)]">
          No subject allocations assigned to your Faculty ID yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Cohort</th>
                <th className="px-5 py-3 text-right">Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {allocations.map((a) => (
                <tr
                  key={a.id}
                  className="transition-colors hover:bg-[var(--bg-surface-elevated)]"
                >
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <Badge variant="primary">{a.subjectCode}</Badge>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-primary)]">
                    {a.subjectName}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[var(--text-secondary)]">
                    {a.branchCode} · Sem {a.semesterNumber} ({a.section})
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-right text-xs text-[var(--text-muted)]">
                    {a.academicSessionLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
