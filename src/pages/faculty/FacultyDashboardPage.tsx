import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  FileUp,
  Users,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { PageTransition, StaggerGrid, StaggerItem } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import {
  facultyService,
  type AttendanceSessionSummary,
  type FacultyAllocation,
  type FacultyMaterialRow,
  type FacultyNoticeRow,
  type FacultyProfileData,
} from '@/services/facultyService';

export function FacultyDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FacultyProfileData | null>(null);
  const [allocations, setAllocations] = useState<FacultyAllocation[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [sessions, setSessions] = useState<AttendanceSessionSummary[]>([]);
  const [materials, setMaterials] = useState<FacultyMaterialRow[]>([]);
  const [notices, setNotices] = useState<FacultyNoticeRow[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      facultyService.getFacultyProfile(),
      facultyService.getAssignedAllocations(),
      facultyService.getAssignedStudents(),
      facultyService.getRecentAttendanceSessions(),
      facultyService.getFacultyMaterials(),
      facultyService.getFacultyNotices(),
    ]).then(([prof, allocs, studs, sess, mats, nots]) => {
      if (!active) return;
      setProfile(prof);
      setAllocations(allocs);
      setStudentCount(studs.length);
      setSessions(sess);
      setMaterials(mats);
      setNotices(nots);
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

  const uniqueSubjects = Array.from(new Set(allocations.map((a) => a.subjectCode)));
  const uniqueBranches = Array.from(new Set(allocations.map((a) => a.branchCode).filter(Boolean)));
  const uniqueSemesters = Array.from(
    new Set(allocations.map((a) => `Sem ${a.semesterNumber}`))
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={profile ? `Welcome, ${profile.fullName}` : 'Faculty Workspace'}
        subtitle={
          profile
            ? `${profile.facultyId} • ${profile.designation} • ${profile.departmentName}`
            : 'Assigned subjects and academic operations'
        }
        action={
          <Link to="/faculty/attendance">
            <Button size="sm">
              <CalendarCheck className="h-4 w-4" />
              Mark Attendance
            </Button>
          </Link>
        }
      />

      <StaggerGrid className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard
            label="Assigned Subjects"
            value={uniqueSubjects.length}
            hint={uniqueBranches.join(', ') || 'No branches'}
            icon={<BookOpen className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Assigned Students"
            value={studentCount}
            hint={uniqueSemesters.join(', ') || 'No semesters'}
            icon={<Users className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Recent Sessions"
            value={sessions.length}
            hint="Attendance logged"
            icon={<CalendarCheck className="h-5 w-5" />}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Uploaded Materials"
            value={materials.length}
            hint="Notes & resources"
            icon={<FileUp className="h-5 w-5" />}
          />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Today's / Assigned Classes */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Assigned Classes & Subjects</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {allocations.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No subject allocations assigned to your Faculty ID yet.
              </p>
            ) : (
              allocations.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{a.subjectCode}</Badge>
                      <Badge variant="neutral">
                        {a.branchCode} • Sem {a.semesterNumber} ({a.section})
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">{a.subjectName}</p>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{a.academicSessionLabel}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Attendance */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Recent Attendance Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sessions.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No attendance sessions recorded yet.</p>
            ) : (
              sessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {s.subjectCode} • Sec {s.section}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {s.sessionDate} • {s.sessionSlot}
                    </p>
                  </div>
                  <Badge variant="success">
                    {s.presentCount} P / {s.absentCount} A
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Uploads */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Recent Uploads</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {materials.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No study materials uploaded yet.</p>
            ) : (
              materials.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {m.subjectCode} • {m.unitLabel}
                    </p>
                  </div>
                  <Badge variant="neutral">{m.materialType}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Latest Notices */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Latest Notices</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {notices.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notices published yet.</p>
            ) : (
              notices.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">{n.category}</Badge>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold">{n.title}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
