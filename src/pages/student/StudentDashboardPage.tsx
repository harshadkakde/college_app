import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardList,
  FileText,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { PageTransition, StaggerGrid, StaggerItem } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ProgressBar, Skeleton } from '@/components/ui/Progress';
import {
  studentService,
  type AssignmentWithSubmission,
  type NoticeData,
  type StudentProfileData,
  type StudyMaterialData,
  type SubjectAttendanceSummary,
} from '@/services/studentService';

export function StudentDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [attendancePct, setAttendancePct] = useState(0);
  const [bySubject, setBySubject] = useState<SubjectAttendanceSummary[]>([]);
  const [notices, setNotices] = useState<NoticeData[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialData[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      studentService.getStudentProfile(),
      studentService.getAttendanceData(),
      studentService.getNotices(),
      studentService.getStudyMaterials(),
      studentService.getAssignments(),
    ]).then(([prof, att, nots, mats, asgs]) => {
      if (!active) return;
      setProfile(prof);
      setAttendancePct(att.overall.percentage);
      setBySubject(att.bySubject);
      setNotices(nots);
      setMaterials(mats);
      setAssignments(asgs);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-64" />
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const pendingAssignments = assignments.filter((a) => !a.submission);
  const upcomingEvents = notices.filter((n) => n.category === 'Event' || n.category === 'Holiday');

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile?.fullName.split(' ')[0] ?? 'Student'}`}
        subtitle={
          profile
            ? `${profile.enrollmentNumber} • ${profile.branchName} (${profile.semesterLabel})`
            : 'Student Academic Workspace'
        }
        action={
          <Link to="/student/syllabus">
            <Button variant="secondary" size="sm">
              <BookOpen className="h-4 w-4" />
              RGPV Syllabus
            </Button>
          </Link>
        }
      />

      <StaggerGrid className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard
            label="Attendance"
            value={`${attendancePct}%`}
            hint={bySubject.length > 0 ? `${bySubject.length} subjects tracked` : 'No sessions yet'}
            icon={<CalendarCheck className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Pending Work"
            value={`${pendingAssignments.length} Due`}
            hint={`${assignments.length} total assignments`}
            icon={<ClipboardList className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Recent Notes"
            value={materials.length}
            hint="Study materials available"
            icon={<FileText className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Upcoming Events"
            value={upcomingEvents.length}
            hint="Campus & holiday updates"
            icon={<Calendar className="h-5 w-5" />}
          />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Attendance Overview */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Attendance Overview</CardTitle>
            <Link
              to="/student/attendance"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {bySubject.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No attendance sessions recorded yet for your enrolled subjects.
              </p>
            ) : (
              bySubject.slice(0, 5).map((subj) => (
                <div key={subj.subjectId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium truncate pr-2">
                      <span className="text-[var(--color-primary)] font-semibold">
                        {subj.subjectCode}
                      </span>{' '}
                      • {subj.subjectName}
                    </span>
                    <span className="shrink-0 text-xs font-semibold">{subj.percentage}%</span>
                  </div>
                  <ProgressBar value={subj.percentage} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Latest Notices */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Latest Notices</CardTitle>
            </div>
            <Link
              to="/student/notices"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {notices.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notices published yet.</p>
            ) : (
              notices.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={n.isPinned ? 'primary' : 'neutral'}>{n.category}</Badge>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold">{n.title}</h4>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{n.summary}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recently Uploaded Notes */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recently Uploaded Notes</CardTitle>
            <Link
              to="/student/notes"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              Browse notes <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {materials.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No study materials uploaded yet.</p>
            ) : (
              materials.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {m.subjectCode} • {m.unitLabel} • {m.facultyName}
                    </p>
                  </div>
                  <Badge variant="neutral">{m.materialType}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Pending Assignments */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Pending Assignments</CardTitle>
            <Link
              to="/student/assignments"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              All assignments <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingAssignments.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No pending assignments.</p>
            ) : (
              pendingAssignments.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{a.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {a.subjectCode} • Due {new Date(a.dueDate).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge variant="warning">Due</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
