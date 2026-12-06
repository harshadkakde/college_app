import React, { useState } from 'react';
import { BarChart3, BookOpen, CalendarCheck, CheckCircle2, Users } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { useDemo, type DemoMarkStatus } from '@/hooks/useDemo';
import {
  DEMO_ASSIGNMENTS,
  DEMO_CLASS_STUDENTS,
  DEMO_FACULTY_PROFILE,
  DEMO_SUBJECTS,
} from '@/services/demoData';
import { cn } from '@/utils/cn';

export function DemoFacultyDashboardPage() {
  const { demoNotices, demoNotes } = useDemo();
  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Welcome, ${DEMO_FACULTY_PROFILE.fullName}`}
        subtitle={`${DEMO_FACULTY_PROFILE.facultyId} • ${DEMO_FACULTY_PROFILE.department}`}
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned Subjects" value={DEMO_SUBJECTS.length} hint="Sample Allocation" icon={<BookOpen className="h-5 w-5" />} />
        <StatCard label="Sample Students" value={DEMO_CLASS_STUDENTS.length} hint="Demo Section A" icon={<Users className="h-5 w-5" />} />
        <StatCard label="Sample Materials" value={demoNotes.length} hint="Uploaded PDFs" icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="Notices" value={demoNotices.length} hint="Demo Circulars" icon={<BarChart3 className="h-5 w-5" />} />
      </div>

      <Card>
        <CardHeader><CardTitle>Sample Class Roster</CardTitle></CardHeader>
        <CardContent className="space-y-2.5">
          {DEMO_CLASS_STUDENTS.map((s) => (
            <div key={s.enrollment} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-sm">
              <div>
                <p className="font-semibold">{s.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{s.enrollment}</p>
              </div>
              <Badge variant={s.attendance >= 75 ? 'success' : 'warning'}>{s.attendance}%</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function DemoFacultyAttendancePage() {
  const {
    demoAttendanceMarks,
    setDemoAttendanceMark,
    demoPublishedAttendance,
    publishDemoAttendance,
  } = useDemo();

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Simulated Attendance Marking (Demo)"
        subtitle="Changes are stored in temporary memory only and never touch real records"
        action={
          <Button size="sm" onClick={publishDemoAttendance}>
            <CalendarCheck className="h-4 w-4" /> Simulate Publish
          </Button>
        }
      />

      {demoPublishedAttendance && (
        <div className="flex items-center gap-2 rounded-xl bg-[var(--status-success-soft)] px-4 py-3 text-xs font-medium text-[var(--status-success)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>Simulated attendance published to temporary Demo state (no database writes).</span>
        </div>
      )}

      <div className="space-y-2.5">
        {DEMO_CLASS_STUDENTS.map((st) => {
          const cur = demoAttendanceMarks[st.enrollment] ?? 'present';
          return (
            <Card key={st.enrollment}>
              <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">{st.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{st.enrollment}</p>
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['present', 'Present'],
                      ['absent', 'Absent'],
                      ['approved_leave', 'Leave'],
                    ] as Array<[DemoMarkStatus, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDemoAttendanceMark(st.enrollment, val)}
                      className={cn(
                        'rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer',
                        cur === val
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'border-[var(--border-default)] text-[var(--text-secondary)]'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </PageTransition>
  );
}

export function DemoFacultyResourcesPage() {
  const { demoNotices, addDemoNotice, demoNotes } = useDemo();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    addDemoNotice(title.trim(), summary.trim());
    setTitle('');
    setSummary('');
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Materials, Notices & Analytics (Demo)" subtitle="Simulated faculty tools" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Simulate Notice Publishing</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleAddNotice} className="space-y-3">
              <Input label="Notice Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sample announcement" required />
              <Input label="Summary" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short notice summary" required />
              <Button type="submit" size="sm">Publish in Demo</Button>
            </form>
            <div className="mt-4 space-y-2">
              {demoNotices.slice(0, 3).map((n) => (
                <div key={n.id} className="rounded-xl border border-[var(--border-subtle)] p-2.5 text-xs">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-[var(--text-muted)]">{n.summary}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Sample Academic Analytics & Materials</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {DEMO_SUBJECTS.map((s) => (
              <div key={s.code} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{s.code} • {s.name}</span>
                  <span className="font-bold">{s.percentage}%</span>
                </div>
                <ProgressBar value={s.percentage} />
              </div>
            ))}
            <div className="border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
              Sample Assignments: {DEMO_ASSIGNMENTS.length} • Sample Notes: {demoNotes.length}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
