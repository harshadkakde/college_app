import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarCheck,
  FileUp,
  Users,
} from 'lucide-react';
import { ClassOverview } from '@/components/faculty/ClassOverview';
import { FacultyQuickActions } from '@/components/faculty/FacultyQuickActions';
import { FacultyStatCard } from '@/components/faculty/FacultyStatCard';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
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
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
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
      {/* Compact Workspace Header */}
      <section className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {profile ? profile.fullName : 'Faculty Workspace'}
            </h1>
            {profile?.designation && (
              <Badge variant="primary">{profile.designation}</Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {profile
              ? `${profile.facultyId} · ${profile.departmentName}`
              : 'Assigned subjects, attendance operations, and academic resources'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/faculty/analytics"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--color-primary)]"
          >
            Attendance Analytics <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Quick Operations Strip */}
      <FacultyQuickActions />

      {/* Analytical KPI Strip */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <FacultyStatCard
          label="Assigned Subjects"
          value={uniqueSubjects.length}
          hint={uniqueBranches.join(', ') || 'No branches'}
          icon={<BookOpen className="h-4 w-4" />}
        />
        <FacultyStatCard
          label="Assigned Students"
          value={studentCount}
          hint={uniqueSemesters.join(', ') || 'No semesters'}
          icon={<Users className="h-4 w-4" />}
        />
        <FacultyStatCard
          label="Sessions Logged"
          value={sessions.length}
          hint="Recent attendance entries"
          icon={<CalendarCheck className="h-4 w-4" />}
        />
        <FacultyStatCard
          label="Uploaded Materials"
          value={materials.length}
          hint="Notes & study resources"
          icon={<FileUp className="h-4 w-4" />}
        />
      </div>

      {/* Assigned Classes Table */}
      <ClassOverview allocations={allocations} />

      {/* Recent Sessions, Uploads & Notices */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Attendance Sessions */}
        <section className="lg:col-span-5 rounded-xl border border-[var(--border-default)] bg-[var(--card-bg)] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Recent Attendance
            </h2>
            <Link
              to="/faculty/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {sessions.length === 0 ? (
              <p className="p-5 text-sm text-[var(--text-muted)]">
                No attendance sessions recorded yet.
              </p>
            ) : (
              sessions.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {s.subjectCode} · Sec {s.section}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {s.sessionDate} · {s.sessionSlot}
                    </p>
                  </div>
                  <Badge variant="success">
                    {s.presentCount}P / {s.absentCount}A
                  </Badge>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Uploads */}
        <section className="lg:col-span-4 rounded-xl border border-[var(--border-default)] bg-[var(--card-bg)] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Recent Uploads
            </h2>
            <Link
              to="/faculty/notes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              Upload <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {materials.length === 0 ? (
              <p className="p-5 text-sm text-[var(--text-muted)]">
                No study materials uploaded yet.
              </p>
            ) : (
              materials.slice(0, 4).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {m.title}
                    </p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {m.subjectCode} · {m.unitLabel}
                    </p>
                  </div>
                  <Badge variant="neutral">{m.materialType}</Badge>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Latest Notices */}
        <section className="lg:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--card-bg)] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <div className="flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Notices
              </h2>
            </div>
            <Link
              to="/faculty/notices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {notices.length === 0 ? (
              <p className="p-5 text-sm text-[var(--text-muted)]">No notices published yet.</p>
            ) : (
              notices.slice(0, 4).map((n) => (
                <div key={n.id} className="px-5 py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">{n.category}</Badge>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {n.title}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
