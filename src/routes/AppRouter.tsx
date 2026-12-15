import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  FileUp,
  Globe,
  LayoutDashboard,
  Megaphone,
  Settings,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Skeleton } from '@/components/ui/Progress';
import { useAuth } from '@/hooks/useAuth';
import { DashboardShell, type ShellNavItem } from '@/layouts/DashboardShell';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { DemoLayout } from '@/layouts/DemoLayout';
import { DEMO_FACULTY_PROFILE, DEMO_STUDENT_PROFILE } from '@/services/demoData';

// Public Website & Campus App Login
import { PublicWebsitePage } from '@/pages/public/PublicWebsitePage';
import { ApplicationLoginPage } from '@/pages/app/ApplicationLoginPage';
import { StudentLoginPage } from '@/pages/auth/StudentLoginPage';
import { FacultyLoginPage } from '@/pages/auth/FacultyLoginPage';

// Lazy-loaded Demo Pages
const DemoRoleSelectPage = lazy(() =>
  import('@/pages/demo/DemoRoleSelectPage').then((m) => ({ default: m.DemoRoleSelectPage }))
);
const DemoStudentDashboardPage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentDashboardPage }))
);
const DemoStudentAttendancePage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentAttendancePage }))
);
const DemoStudentMaterialsPage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentMaterialsPage }))
);
const DemoStudentNoticesPage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentNoticesPage }))
);
const DemoStudentAssignmentsPage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentAssignmentsPage }))
);
const DemoStudentFinancePage = lazy(() =>
  import('@/pages/demo/DemoStudentPages').then((m) => ({ default: m.DemoStudentFinancePage }))
);
const DemoFacultyDashboardPage = lazy(() =>
  import('@/pages/demo/DemoFacultyPages').then((m) => ({ default: m.DemoFacultyDashboardPage }))
);
const DemoFacultyAttendancePage = lazy(() =>
  import('@/pages/demo/DemoFacultyPages').then((m) => ({ default: m.DemoFacultyAttendancePage }))
);
const DemoFacultyResourcesPage = lazy(() =>
  import('@/pages/demo/DemoFacultyPages').then((m) => ({ default: m.DemoFacultyResourcesPage }))
);

// Lazy-loaded Auth Pages
const StudentRegisterPage = lazy(() =>
  import('@/pages/auth/StudentRegisterPage').then((m) => ({ default: m.StudentRegisterPage }))
);
const FacultyRegisterPage = lazy(() =>
  import('@/pages/auth/FacultyRegisterPage').then((m) => ({ default: m.FacultyRegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const UnauthorizedPage = lazy(() =>
  import('@/pages/auth/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);

// Lazy-loaded Student Pages
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const StudentProfilePage = lazy(() =>
  import('@/pages/student/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage }))
);
const StudentAttendancePage = lazy(() =>
  import('@/pages/student/StudentAttendancePage').then((m) => ({ default: m.StudentAttendancePage }))
);
const StudentFeesPage = lazy(() =>
  import('@/pages/student/StudentFeesPage').then((m) => ({ default: m.StudentFeesPage }))
);
const StudentScholarshipsPage = lazy(() =>
  import('@/pages/student/StudentScholarshipsPage').then((m) => ({ default: m.StudentScholarshipsPage }))
);
const StudentNotesPage = lazy(() =>
  import('@/pages/student/StudentNotesPage').then((m) => ({ default: m.StudentNotesPage }))
);
const StudentSubjectsPage = lazy(() =>
  import('@/pages/student/StudentSubjectsPage').then((m) => ({ default: m.StudentSubjectsPage }))
);
const StudentSyllabusPage = lazy(() =>
  import('@/pages/student/StudentSyllabusPage').then((m) => ({ default: m.StudentSyllabusPage }))
);
const StudentNoticesPage = lazy(() =>
  import('@/pages/student/StudentNoticesPage').then((m) => ({ default: m.StudentNoticesPage }))
);
const StudentAssignmentsPage = lazy(() =>
  import('@/pages/student/StudentAssignmentsPage').then((m) => ({ default: m.StudentAssignmentsPage }))
);
const StudentSettingsPage = lazy(() =>
  import('@/pages/student/StudentSettingsPage').then((m) => ({ default: m.StudentSettingsPage }))
);

// Lazy-loaded Faculty Pages
const FacultyDashboardPage = lazy(() =>
  import('@/pages/faculty/FacultyDashboardPage').then((m) => ({ default: m.FacultyDashboardPage }))
);
const FacultyStudentsPage = lazy(() =>
  import('@/pages/faculty/FacultyStudentsPage').then((m) => ({ default: m.FacultyStudentsPage }))
);
const FacultyAttendancePage = lazy(() =>
  import('@/pages/faculty/FacultyAttendancePage').then((m) => ({ default: m.FacultyAttendancePage }))
);
const FacultyNotesUploadPage = lazy(() =>
  import('@/pages/faculty/FacultyNotesUploadPage').then((m) => ({ default: m.FacultyNotesUploadPage }))
);
const FacultyNoticesPage = lazy(() =>
  import('@/pages/faculty/FacultyNoticesPage').then((m) => ({ default: m.FacultyNoticesPage }))
);
const FacultyAssignmentsPage = lazy(() =>
  import('@/pages/faculty/FacultyAssignmentsPage').then((m) => ({ default: m.FacultyAssignmentsPage }))
);
const FacultyResourcesPage = lazy(() =>
  import('@/pages/faculty/FacultyResourcesPage').then((m) => ({ default: m.FacultyResourcesPage }))
);
const FacultySettingsPage = lazy(() =>
  import('@/pages/faculty/FacultySettingsPage').then((m) => ({ default: m.FacultySettingsPage }))
);

// Lazy-loaded Shared Ecosystem Pages
const AcademicCalendarPage = lazy(() =>
  import('@/pages/common/AcademicCalendarPage').then((m) => ({ default: m.AcademicCalendarPage }))
);
const RgpvResourcesPage = lazy(() =>
  import('@/pages/common/RgpvResourcesPage').then((m) => ({ default: m.RgpvResourcesPage }))
);
const AttendanceAnalyticsPage = lazy(() =>
  import('@/pages/common/AttendanceAnalyticsPage').then((m) => ({ default: m.AttendanceAnalyticsPage }))
);

// Lazy-loaded Private Admin Pages
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminInviteRegisterPage = lazy(() =>
  import('@/pages/admin/AdminInviteRegisterPage').then((m) => ({ default: m.AdminInviteRegisterPage }))
);
const AdminAdministratorsPage = lazy(() =>
  import('@/pages/admin/AdminAdministratorsPage').then((m) => ({ default: m.AdminAdministratorsPage }))
);
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminStudentsPage }))
);
const AdminFacultyPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminFacultyPage }))
);
const AdminDepartmentsPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminDepartmentsPage }))
);
const AdminSessionsPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminSessionsPage }))
);
const AdminAttendancePage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminAttendancePage }))
);
const AdminNoticesPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminNoticesPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('@/pages/admin/AdminModulesPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);

function RouteFallback() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

const STUDENT_NAV: ShellNavItem[] = [
  { label: 'Dashboard', path: '/student', icon: <LayoutDashboard className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Attendance', path: '/student/attendance', icon: <CalendarCheck className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notes', path: '/student/notes', icon: <FileText className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notices', path: '/student/notices', icon: <Bell className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Academic Profile', path: '/student/profile', icon: <User className="h-4 w-4" /> },
  { label: 'Subjects', path: '/student/subjects', icon: <BookOpen className="h-4 w-4" /> },
  { label: 'RGPV Syllabus', path: '/student/syllabus', icon: <BookMarked className="h-4 w-4" /> },
  { label: 'RGPV Updates', path: '/student/rgpv', icon: <Globe className="h-4 w-4" /> },
  { label: 'Calendar', path: '/student/calendar', icon: <Calendar className="h-4 w-4" /> },
  { label: 'Assignments', path: '/student/assignments', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Fees', path: '/student/fees', icon: <CreditCard className="h-4 w-4" /> },
  { label: 'Scholarships', path: '/student/scholarships', icon: <Award className="h-4 w-4" /> },
  { label: 'Settings', path: '/student/settings', icon: <Settings className="h-4 w-4" /> },
];

const FACULTY_NAV: ShellNavItem[] = [
  { label: 'Dashboard', path: '/faculty', icon: <LayoutDashboard className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Attendance', path: '/faculty/attendance', icon: <CalendarCheck className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notes Upload', path: '/faculty/notes', icon: <FileUp className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notices', path: '/faculty/notices', icon: <Megaphone className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Assignments', path: '/faculty/assignments', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Analytics', path: '/faculty/analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Calendar', path: '/faculty/calendar', icon: <Calendar className="h-4 w-4" /> },
  { label: 'RGPV Updates', path: '/faculty/rgpv', icon: <Globe className="h-4 w-4" /> },
  { label: 'Students', path: '/faculty/students', icon: <Users className="h-4 w-4" /> },
  { label: 'Resources', path: '/faculty/resources', icon: <BookMarked className="h-4 w-4" /> },
  { label: 'Settings', path: '/faculty/settings', icon: <Settings className="h-4 w-4" /> },
];

const ADMIN_NAV: ShellNavItem[] = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Students', path: '/admin/students', icon: <Users className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Faculty', path: '/admin/faculty', icon: <User className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Departments', path: '/admin/departments', icon: <BookOpen className="h-4 w-4" /> },
  { label: 'Sessions', path: '/admin/academic-sessions', icon: <BookMarked className="h-4 w-4" /> },
  { label: 'Attendance', path: '/admin/attendance', icon: <CalendarCheck className="h-4 w-4" /> },
  { label: 'Notices', path: '/admin/notices', icon: <Megaphone className="h-4 w-4" /> },
  { label: 'Audit Logs', path: '/admin/audit-logs', icon: <FileText className="h-4 w-4" /> },
  { label: 'Administrators', path: '/admin/administrators', icon: <Shield className="h-4 w-4" />, mobilePrimary: true },
];

const DEMO_STUDENT_NAV: ShellNavItem[] = [
  { label: 'Dashboard', path: '/demo/student', icon: <LayoutDashboard className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Attendance', path: '/demo/student/attendance', icon: <CalendarCheck className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notes', path: '/demo/student/materials', icon: <FileText className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Notices', path: '/demo/student/notices', icon: <Bell className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Assignments', path: '/demo/student/assignments', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Fees & Grants', path: '/demo/student/finance', icon: <CreditCard className="h-4 w-4" /> },
];

const DEMO_FACULTY_NAV: ShellNavItem[] = [
  { label: 'Dashboard', path: '/demo/faculty', icon: <LayoutDashboard className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Attendance', path: '/demo/faculty/attendance', icon: <CalendarCheck className="h-4 w-4" />, mobilePrimary: true },
  { label: 'Tools & Analytics', path: '/demo/faculty/resources', icon: <BarChart3 className="h-4 w-4" />, mobilePrimary: true },
];

export function AppRouter() {
  const { profile } = useAuth();

  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* 1. Public Institutional Website (No dashboard sidebar) */}
          <Route path="/" element={<PublicWebsitePage />} />

          {/* 2. Campus Application Entry & Auth */}
          <Route path="/app" element={<Navigate to="/app/login" replace />} />
          <Route path="/app/login" element={<ApplicationLoginPage />} />
          <Route path="/app/student/dashboard" element={<Navigate to="/student" replace />} />
          <Route path="/app/faculty/dashboard" element={<Navigate to="/faculty" replace />} />
          <Route path="/login/student" element={<StudentLoginPage />} />
          <Route path="/login/faculty" element={<FacultyLoginPage />} />
          <Route path="/register/student" element={<StudentRegisterPage />} />
          <Route path="/register/faculty" element={<FacultyRegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* 3. Isolated Demo Mode (Synthetic sample data only, zero real DB access) */}
          <Route path="/demo" element={<DemoRoleSelectPage />} />
          <Route
            path="/demo/student"
            element={
              <DemoLayout
                roleLabel="Student Demo"
                userName={DEMO_STUDENT_PROFILE.fullName}
                userMeta={DEMO_STUDENT_PROFILE.enrollmentNumber}
                navItems={DEMO_STUDENT_NAV}
              />
            }
          >
            <Route index element={<DemoStudentDashboardPage />} />
            <Route path="attendance" element={<DemoStudentAttendancePage />} />
            <Route path="materials" element={<DemoStudentMaterialsPage />} />
            <Route path="notices" element={<DemoStudentNoticesPage />} />
            <Route path="assignments" element={<DemoStudentAssignmentsPage />} />
            <Route path="finance" element={<DemoStudentFinancePage />} />
          </Route>

          <Route
            path="/demo/faculty"
            element={
              <DemoLayout
                roleLabel="Faculty Demo"
                userName={DEMO_FACULTY_PROFILE.fullName}
                userMeta={DEMO_FACULTY_PROFILE.facultyId}
                navItems={DEMO_FACULTY_NAV}
              />
            }
          >
            <Route index element={<DemoFacultyDashboardPage />} />
            <Route path="attendance" element={<DemoFacultyAttendancePage />} />
            <Route path="resources" element={<DemoFacultyResourcesPage />} />
          </Route>

          {/* Student Portal (Protected: student role only) */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout
                  userName={profile?.fullName || 'Student'}
                  userMeta={profile?.enrollmentNumber || profile?.email || ''}
                  navItems={STUDENT_NAV}
                  noticesPath="/student/notices"
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboardPage />} />
            <Route path="profile" element={<StudentProfilePage />} />
            <Route path="attendance" element={<StudentAttendancePage />} />
            <Route path="fees" element={<StudentFeesPage />} />
            <Route path="scholarships" element={<StudentScholarshipsPage />} />
            <Route path="notes" element={<StudentNotesPage />} />
            <Route path="subjects" element={<StudentSubjectsPage />} />
            <Route path="syllabus" element={<StudentSyllabusPage />} />
            <Route path="rgpv" element={<RgpvResourcesPage />} />
            <Route path="calendar" element={<AcademicCalendarPage />} />
            <Route path="notices" element={<StudentNoticesPage />} />
            <Route path="assignments" element={<StudentAssignmentsPage />} />
            <Route path="settings" element={<StudentSettingsPage />} />
          </Route>

          {/* Faculty Portal (Protected: approved faculty role only) */}
          <Route
            path="/faculty"
            element={
              <ProtectedRoute allowedRoles={['faculty']}>
                <FacultyLayout
                  userName={profile?.fullName || 'Faculty'}
                  userMeta={profile?.facultyId || profile?.email || ''}
                  navItems={FACULTY_NAV}
                  noticesPath="/faculty/notices"
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<FacultyDashboardPage />} />
            <Route path="students" element={<FacultyStudentsPage />} />
            <Route path="attendance" element={<FacultyAttendancePage />} />
            <Route path="notes" element={<FacultyNotesUploadPage />} />
            <Route path="notices" element={<FacultyNoticesPage />} />
            <Route path="assignments" element={<FacultyAssignmentsPage />} />
            <Route path="analytics" element={<AttendanceAnalyticsPage />} />
            <Route path="calendar" element={<AcademicCalendarPage />} />
            <Route path="rgpv" element={<RgpvResourcesPage />} />
            <Route path="resources" element={<FacultyResourcesPage />} />
            <Route path="settings" element={<FacultySettingsPage />} />
          </Route>

          {/* Private Admin Auth Routes (not linked on public screens) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/invite" element={<AdminInviteRegisterPage />} />

          {/* Restricted Admin Portal (Protected: verified & active admin role only) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <DashboardShell
                  roleLabel={profile?.isSuperAdmin ? 'Super Admin' : 'Admin'}
                  userName={profile?.fullName || 'Administrator'}
                  userMeta={profile?.adminCode || profile?.email || ''}
                  navItems={ADMIN_NAV}
                  noticesPath="/admin/notices"
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route
              path="students"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="manage_students">
                  <AdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="manage_faculty">
                  <AdminFacultyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="departments"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="manage_departments">
                  <AdminDepartmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="academic-sessions"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="manage_sessions">
                  <AdminSessionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="view_attendance">
                  <AdminAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="notices"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="manage_notices">
                  <AdminNoticesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit-logs"
              element={
                <ProtectedRoute allowedRoles={['admin']} requiredPermission="view_audit_logs">
                  <AdminAuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="administrators"
              element={
                <ProtectedRoute allowedRoles={['admin']} requireSuperAdmin>
                  <AdminAdministratorsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
