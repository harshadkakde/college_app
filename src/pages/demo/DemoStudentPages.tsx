import { useState } from 'react';
import {
  Award,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Eye,
  Search,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/Progress';
import { useDemo } from '@/hooks/useDemo';
import {
  DEMO_ASSIGNMENTS,
  DEMO_CALENDAR_EVENTS,
  DEMO_FEES,
  DEMO_SCHOLARSHIPS,
  DEMO_STUDENT_PROFILE,
  DEMO_SUBJECTS,
} from '@/services/demoData';

export function DemoStudentDashboardPage() {
  const { demoNotices, demoNotes, submittedAssignmentIds } = useDemo();
  const overallPct = Math.round(
    DEMO_SUBJECTS.reduce((a, b) => a + b.percentage, 0) / DEMO_SUBJECTS.length
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Welcome, ${DEMO_STUDENT_PROFILE.fullName}`}
        subtitle={`${DEMO_STUDENT_PROFILE.enrollmentNumber} • ${DEMO_STUDENT_PROFILE.branch} • ${DEMO_STUDENT_PROFILE.semester}`}
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Attendance" value={`${overallPct}%`} hint="Sample Subject Avg" icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="CGPA (Sample)" value={DEMO_STUDENT_PROFILE.cgpa} hint={DEMO_STUDENT_PROFILE.academicYear} icon={<Award className="h-5 w-5" />} />
        <StatCard label="Study Notes" value={demoNotes.length} hint="Sample Unit PDFs" icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Pending Work" value={Math.max(0, 1 - submittedAssignmentIds.length)} hint="Interactive Demo" icon={<Bell className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Subject-Wise Attendance (Sample)</CardTitle></CardHeader>
          <CardContent className="space-y-3.5">
            {DEMO_SUBJECTS.map((s) => (
              <div key={s.code} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span>{s.code} • {s.name}</span>
                  <span>{s.percentage}%</span>
                </div>
                <ProgressBar value={s.percentage} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Sample Notices</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {demoNotices.slice(0, 3).map((n) => (
              <div key={n.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 space-y-1">
                <div className="flex justify-between">
                  <Badge variant="primary">{n.category}</Badge>
                  <span className="text-[11px] text-[var(--text-muted)]">{n.date}</span>
                </div>
                <p className="text-sm font-semibold">{n.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function DemoStudentAttendancePage() {
  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Attendance Overview (Demo)" subtitle="Interactive sample attendance breakdown" />
      <div className="grid gap-4 sm:grid-cols-2">
        {DEMO_SUBJECTS.map((s) => (
          <Card key={s.code}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="primary">{s.code}</Badge>
                <span className="text-xl font-bold">{s.percentage}%</span>
              </div>
              <h3 className="text-sm font-semibold">{s.name}</h3>
              <ProgressBar value={s.percentage} />
              <p className="text-xs text-[var(--text-muted)]">Attended: {s.attended} / {s.total} classes</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageTransition>
  );
}

export function DemoStudentMaterialsPage() {
  const { demoNotes } = useDemo();
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<(typeof demoNotes)[number] | null>(null);

  const filtered = demoNotes.filter(
    (n) =>
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      n.code.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Study Materials (Demo)" subtitle="Search and preview sample unit notes" />
      <div className="max-w-md">
        <Input
          placeholder="Search sample notes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((n) => (
          <Card key={n.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex justify-between">
                <Badge variant="primary">{n.code}</Badge>
                <span className="text-xs text-[var(--text-muted)]">{n.unit} • {n.size}</span>
              </div>
              <h3 className="font-semibold text-sm">{n.title}</h3>
              <Button variant="secondary" size="sm" onClick={() => setPreview(n)}>
                <Eye className="h-4 w-4" /> Preview Sample
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title || 'Preview'}>
        <p className="text-sm text-[var(--text-secondary)]">{preview?.preview}</p>
      </Modal>
    </PageTransition>
  );
}

export function DemoStudentNoticesPage() {
  const { demoNotices } = useDemo();
  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Notices & Academic Calendar (Demo)" subtitle="Sample circulars and schedule" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {demoNotices.map((n) => (
            <Card key={n.id}>
              <CardContent className="p-4 space-y-1.5">
                <div className="flex justify-between">
                  <Badge variant="primary">{n.category}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">{n.date}</span>
                </div>
                <h3 className="text-sm font-semibold">{n.title}</h3>
                <p className="text-xs text-[var(--text-secondary)]">{n.summary}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader><CardTitle>Sample Academic Calendar</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {DEMO_CALENDAR_EVENTS.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[var(--color-primary)]" />
                  <span className="font-semibold">{ev.title}</span>
                </div>
                <Badge variant="neutral">{ev.date}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function DemoStudentAssignmentsPage() {
  const { submittedAssignmentIds, markAssignmentSubmitted } = useDemo();
  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Assignments (Demo)" subtitle="Test simulated assignment submission (temporary state)" />
      <div className="space-y-3">
        {DEMO_ASSIGNMENTS.map((a) => {
          const isSimSubmitted = submittedAssignmentIds.includes(a.id);
          const status = isSimSubmitted ? 'Submitted (Demo)' : a.initialStatus;
          return (
            <Card key={a.id}>
              <CardContent className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{a.code}</Badge>
                    <Badge variant={status.startsWith('Evaluated') ? 'success' : status.startsWith('Submitted') ? 'info' : 'warning'}>
                      {status}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold">{a.title}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{a.dueDate} • Max {a.maxMarks} marks</p>
                </div>
                {a.initialStatus === 'Pending' && !isSimSubmitted ? (
                  <Button size="sm" onClick={() => markAssignmentSubmitted(a.id)}>
                    Simulate Submit
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-success)]">
                    <CheckCircle2 className="h-4 w-4" />
                    {a.obtainedMarks ? `${a.obtainedMarks}/${a.maxMarks}` : 'Recorded in Demo'}
                  </span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </PageTransition>
  );
}

export function DemoStudentFinancePage() {
  return (
    <PageTransition className="space-y-6">
      <PageHeader title="Fees & Scholarships (Demo)" subtitle="Sample fee ledger and scholarship schemes" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Sample Fee Overview</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {DEMO_FEES.map((f) => (
              <div key={f.id} className="rounded-xl border border-[var(--border-subtle)] p-3.5 flex justify-between items-center text-sm">
                <div>
                  <p className="font-semibold">{f.semester}</p>
                  <p className="text-xs text-[var(--text-muted)]">Total: ₹{f.total.toLocaleString('en-IN')} • Paid: ₹{f.paid.toLocaleString('en-IN')}</p>
                </div>
                <Badge variant={f.status === 'Paid' ? 'success' : 'warning'}>{f.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Sample Scholarships</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {DEMO_SCHOLARSHIPS.map((s) => (
              <div key={s.id} className="rounded-xl border border-[var(--border-subtle)] p-3.5 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold">{s.name}</span>
                  <Badge variant="primary">{s.status}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{s.provider} • {s.amount} • Due {s.deadline}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
