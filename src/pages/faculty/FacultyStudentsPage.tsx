import { useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar, Skeleton } from '@/components/ui/Progress';
import { facultyService, type AssignedStudentRow } from '@/services/facultyService';

export function FacultyStudentsPage() {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<AssignedStudentRow[]>([]);
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [selected, setSelected] = useState<AssignedStudentRow | null>(null);

  useEffect(() => {
    let active = true;
    facultyService.getAssignedStudents().then((data) => {
      if (!active) return;
      setStudents(data);
      setLoading(false);
    });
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

  const branches = Array.from(new Set(students.map((s) => s.branchCode).filter(Boolean)));
  const semesters = Array.from(new Set(students.map((s) => String(s.semesterNumber)))).sort();

  const filtered = students.filter((s) => {
    const q = query.toLowerCase();
    const matchesQuery =
      s.enrollmentNumber.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q);
    const matchesBranch = branchFilter === 'all' || s.branchCode === branchFilter;
    const matchesSem = semesterFilter === 'all' || String(s.semesterNumber) === semesterFilter;
    return matchesQuery && matchesBranch && matchesSem;
  });

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Assigned Students"
        subtitle="Scoped strictly to students enrolled in your assigned subjects"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search enrollment number or name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
        >
          <option value="all">All Branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
        >
          <option value="all">All Semesters</option>
          {semesters.map((sem) => (
            <option key={sem} value={sem}>
              Semester {sem}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="p-6 text-sm text-[var(--text-muted)]">
              No assigned students match your current filter.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-surface-elevated)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3.5">Enrollment</th>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Branch / Sem</th>
                  <th className="px-5 py-3.5">Subject Attendance</th>
                  <th className="px-5 py-3.5 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((student) => (
                  <tr key={student.studentId} className="hover:bg-[var(--state-hover)]">
                    <td className="px-5 py-3.5 font-semibold text-[var(--color-primary)]">
                      {student.enrollmentNumber}
                    </td>
                    <td className="px-5 py-3.5 font-medium">{student.fullName}</td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                      {student.branchCode} • Sem {student.semesterNumber} ({student.section})
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {student.subjectAttendance.map((sa) => (
                          <Badge
                            key={sa.subjectId}
                            variant={sa.percentage >= 75 ? 'success' : 'warning'}
                          >
                            {sa.subjectCode}: {sa.percentage}%
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(student)}>
                        <Eye className="h-4 w-4" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName || 'Student Profile'}
        description={
          selected
            ? `${selected.enrollmentNumber} • ${selected.branchName} • Sem ${selected.semesterNumber}`
            : ''
        }
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-3.5 space-y-1 text-xs">
              <p>
                <strong>Email:</strong> {selected.email}
              </p>
              <p>
                <strong>Batch:</strong> {selected.batch} • <strong>Section:</strong>{' '}
                {selected.section}
              </p>
              {selected.cgpa !== null && (
                <p>
                  <strong>CGPA:</strong> {selected.cgpa}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Subject-Specific Attendance History
              </h4>
              {selected.subjectAttendance.map((sa) => (
                <div key={sa.subjectId} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">
                      {sa.subjectCode} • {sa.subjectName}
                    </span>
                    <span className="font-semibold">
                      {sa.attended}/{sa.total} ({sa.percentage}%)
                    </span>
                  </div>
                  <ProgressBar value={sa.percentage} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
