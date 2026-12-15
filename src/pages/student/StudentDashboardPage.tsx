import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
} from 'lucide-react';
import { PageTransition, StaggerGrid, StaggerItem } from '@/components/motion/MotionPrimitives';
import { AttendanceOverview } from '@/components/student/AttendanceOverview';
import { StudentStatCard } from '@/components/student/StudentStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Progress';
import {
  studentService,
  type AssignmentWithSubmission,
  type NoticeData,
  type StudentFeeData,
  type StudentProfileData,
  type StudentScholarshipData,
  type StudyMaterialData,
  type SubjectAttendanceSummary,
} from '@/services/studentService';

export function StudentDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState({
    percentage: 0,
    attended: 0,
    total: 0,
  });
  const [bySubject, setBySubject] = useState<SubjectAttendanceSummary[]>([]);
  const [notices, setNotices] = useState<NoticeData[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialData[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);
  const [fees, setFees] = useState<StudentFeeData[]>([]);
  const [scholarships, setScholarships] = useState<StudentScholarshipData[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      studentService.getStudentProfile(),
      studentService.getAttendanceData(),
      studentService.getNotices(),
      studentService.getStudyMaterials(),
      studentService.getAssignments(),
      studentService.getFeesAndPayments(),
      studentService.getScholarships(),
    ]).then(([prof, att, nots, mats, asgs, feeRes, schols]) => {
      if (!active) return;
      setProfile(prof);
      setAttendanceSummary({
        percentage: att.overall.percentage,
        attended: att.overall.attended,
        total: att.overall.total,
      });
      setBySubject(att.bySubject);
      setNotices(nots);
      setMaterials(mats);
      setAssignments(asgs);
      setFees(feeRes.fees);
      setScholarships(schols);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-3xl" />
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32 rounded-3xl" />
          <Skeleton className="h-32 rounded-3xl" />
          <Skeleton className="h-32 rounded-3xl" />
          <Skeleton className="h-32 rounded-3xl" />
        </div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }

  const pendingAssignments = assignments.filter((a) => !a.submission);
  const totalPendingFee = fees.reduce((sum, f) => sum + (f.pendingAmount || 0), 0);
  const latestFee = fees[0] ?? null;
  const activeScholarship = scholarships[0] ?? null;
  const firstName = profile?.fullName.split(' ')[0] ?? 'Student';

  return (
    <PageTransition className="space-y-6">
      {/* Personalized Greeting & Student Profile Overview */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--card-border)] bg-[var(--bg-surface-elevated)] p-5 sm:p-7 shadow-[var(--card-shadow)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>{profile?.academicYear || 'BIST Campus Connect'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {profile
                ? `${profile.enrollmentNumber} · ${profile.branchName} · ${profile.semesterLabel}`
                : 'Your personalized academic workspace for attendance, notes, fees, and notices.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/student/syllabus">
              <Button variant="primary" size="sm" className="rounded-2xl">
                <BookMarked className="h-4 w-4" />
                RGPV Syllabus
              </Button>
            </Link>
            <Link to="/student/calendar">
              <Button variant="secondary" size="sm" className="rounded-2xl">
                <Calendar className="h-4 w-4" />
                Academic Calendar
              </Button>
            </Link>
            <Link to="/student/profile">
              <Button variant="ghost" size="sm" className="rounded-2xl border border-[var(--border-default)]">
                Profile
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Metric Cards */}
      <StaggerGrid className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StudentStatCard
            label="Attendance"
            value={`${attendanceSummary.percentage}%`}
            hint={`${attendanceSummary.attended}/${attendanceSummary.total} classes`}
            icon={<CalendarCheck className="h-5 w-5" />}
            to="/student/attendance"
            tone={attendanceSummary.percentage >= 75 ? 'success' : 'warning'}
          />
        </StaggerItem>
        <StaggerItem>
          <StudentStatCard
            label="Assignments"
            value={`${pendingAssignments.length} Due`}
            hint={`${assignments.length} total assigned`}
            icon={<ClipboardList className="h-5 w-5" />}
            to="/student/assignments"
            tone={pendingAssignments.length > 0 ? 'warning' : 'success'}
          />
        </StaggerItem>
        <StaggerItem>
          <StudentStatCard
            label="Study Notes"
            value={materials.length}
            hint="Unit-wise resources"
            icon={<FileText className="h-5 w-5" />}
            to="/student/notes"
            tone="primary"
          />
        </StaggerItem>
        <StaggerItem>
          <StudentStatCard
            label="Fee Status"
            value={totalPendingFee > 0 ? `₹${totalPendingFee.toLocaleString('en-IN')}` : 'Cleared'}
            hint={latestFee ? `${latestFee.semesterLabel} · ${latestFee.status}` : 'View fee ledger'}
            icon={<CreditCard className="h-5 w-5" />}
            to="/student/fees"
            tone={totalPendingFee > 0 ? 'warning' : 'success'}
          />
        </StaggerItem>
      </StaggerGrid>

      {/* Attendance Progress + Fee & Scholarship Snapshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AttendanceOverview
            overallPercentage={attendanceSummary.percentage}
            attendedClasses={attendanceSummary.attended}
            totalClasses={attendanceSummary.total}
            bySubject={bySubject}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Fee Payment Status */}
          <section className="rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  <CreditCard className="h-4 w-4" />
                </div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Fee Payment Status
                </h2>
              </div>
              <Link
                to="/student/fees"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
              >
                Ledger <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {latestFee ? (
              <div className="mt-4 rounded-2xl bg-[var(--bg-surface-elevated)] p-4 border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    {latestFee.semesterLabel} ({latestFee.academicYear})
                  </span>
                  <Badge
                    variant={
                      latestFee.status === 'Paid'
                        ? 'success'
                        : latestFee.status === 'Partial'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {latestFee.status}
                  </Badge>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold text-[var(--text-primary)]">
                    ₹{latestFee.paidAmount.toLocaleString('en-IN')} paid
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    of ₹{latestFee.totalFee.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[var(--text-muted)]">
                No verified fee records available for this semester yet.
              </p>
            )}
          </section>

          {/* Scholarship Information */}
          <section className="rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)] flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--status-success-soft)] text-[var(--status-success)]">
                  <Award className="h-4 w-4" />
                </div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Scholarships
                </h2>
              </div>
              <Link
                to="/student/scholarships"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
              >
                Explore <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {activeScholarship ? (
              <div className="mt-4 rounded-2xl bg-[var(--bg-surface-elevated)] p-4 border border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {activeScholarship.schemeName}
                  </p>
                  <Badge variant="neutral">{activeScholarship.status}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {activeScholarship.provider} · {activeScholarship.amountLabel}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[var(--text-muted)]">
                Check eligibility and deadlines in the Scholarships portal.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Notices, Assignments & Study Materials */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Latest College Notices */}
        <section className="lg:col-span-5 rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Latest Notices
              </h2>
            </div>
            <Link
              to="/student/notices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              All notices <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {notices.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notices published yet.</p>
            ) : (
              notices.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={n.isPinned ? 'primary' : 'neutral'}>{n.category}</Badge>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{n.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{n.summary}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Upcoming Assignments */}
        <section className="lg:col-span-4 rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Upcoming Assignments
            </h2>
            <Link
              to="/student/assignments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {pendingAssignments.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">All caught up! No pending assignments.</p>
            ) : (
              pendingAssignments.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {a.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {a.subjectCode} · Due {new Date(a.dueDate).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge variant="warning">Due</Badge>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Study Materials & Quick Links */}
        <section className="lg:col-span-3 rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)] flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Recent Notes
              </h2>
              <Link
                to="/student/notes"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
              >
                Notes <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {materials.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No study materials uploaded yet.</p>
              ) : (
                materials.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                  >
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {m.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {m.subjectCode} · {m.unitLabel}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            to="/student/subjects"
            className="flex items-center justify-between rounded-2xl bg-[var(--color-primary-soft)] px-4 py-3 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-soft-hover)]"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              My Enrolled Subjects
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </PageTransition>
  );
}
