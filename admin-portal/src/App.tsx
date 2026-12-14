import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AdminAuthProvider } from '@/hooks/useAdminAuth';
import { AdminGuard } from '@/components/AdminGuard';
import { AdminShell } from '@/layouts/AdminShell';
import { AdminLoginPage } from '@/pages/AdminLoginPage';

const MasterDashboardPage = lazy(() =>
  import('@/pages/MasterDashboardPage').then((m) => ({ default: m.MasterDashboardPage }))
);
const ApprovalsPage = lazy(() =>
  import('@/pages/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage }))
);
const StudentsPage = lazy(() =>
  import('@/pages/StudentsPage').then((m) => ({ default: m.StudentsPage }))
);
const FacultyPage = lazy(() =>
  import('@/pages/FacultyPage').then((m) => ({ default: m.FacultyPage }))
);
const AcademicStructurePage = lazy(() =>
  import('@/pages/AcademicStructurePage').then((m) => ({ default: m.AcademicStructurePage }))
);
const AttendanceControlPage = lazy(() =>
  import('@/pages/AttendanceControlPage').then((m) => ({ default: m.AttendanceControlPage }))
);
const MaterialsControlPage = lazy(() =>
  import('@/pages/MaterialsControlPage').then((m) => ({ default: m.MaterialsControlPage }))
);
const NoticesControlPage = lazy(() =>
  import('@/pages/NoticesControlPage').then((m) => ({ default: m.NoticesControlPage }))
);
const FinanceControlPage = lazy(() =>
  import('@/pages/FinanceControlPage').then((m) => ({ default: m.FinanceControlPage }))
);
const NotificationsControlPage = lazy(() =>
  import('@/pages/NotificationsControlPage').then((m) => ({ default: m.NotificationsControlPage }))
);
const AuditLogsPage = lazy(() =>
  import('@/pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const AdminRolesPage = lazy(() =>
  import('@/pages/AdminRolesPage').then((m) => ({ default: m.AdminRolesPage }))
);
const GlobalSettingsPage = lazy(() =>
  import('@/pages/GlobalSettingsPage').then((m) => ({ default: m.GlobalSettingsPage }))
);
const AutomationCenterPage = lazy(() =>
  import('@/pages/automation/AutomationCenterPage').then((m) => ({ default: m.AutomationCenterPage }))
);

export function App() {
  return (
    <AdminAuthProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="p-8 text-sm text-[#71717a]">Loading administration module...</div>
            }
          >
            <Routes>
              <Route path="/login" element={<AdminLoginPage />} />
              <Route
                path="/"
                element={
                  <AdminGuard>
                    <AdminShell />
                  </AdminGuard>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<MasterDashboardPage />} />
                <Route path="automation" element={<AutomationCenterPage />} />
                <Route path="approvals" element={<AdminGuard requiredPermission="academic_admin"><ApprovalsPage /></AdminGuard>} />
                <Route path="students" element={<AdminGuard requiredPermission="academic_admin"><StudentsPage /></AdminGuard>} />
                <Route path="faculty" element={<AdminGuard requiredPermission="academic_admin"><FacultyPage /></AdminGuard>} />
                <Route path="academics" element={<AdminGuard requiredPermission="academic_admin"><AcademicStructurePage /></AdminGuard>} />
                <Route path="attendance" element={<AdminGuard requiredPermission="attendance_admin"><AttendanceControlPage /></AdminGuard>} />
                <Route path="materials" element={<AdminGuard requiredPermission="content_admin"><MaterialsControlPage /></AdminGuard>} />
                <Route path="notices" element={<AdminGuard requiredPermission="content_admin"><NoticesControlPage /></AdminGuard>} />
                <Route path="finance" element={<AdminGuard requiredPermission="finance_admin"><FinanceControlPage /></AdminGuard>} />
                <Route path="notifications" element={<NotificationsControlPage />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
                <Route path="admins" element={<AdminGuard requireSuperAdmin><AdminRolesPage /></AdminGuard>} />
                <Route path="settings" element={<AdminGuard requireSuperAdmin><GlobalSettingsPage /></AdminGuard>} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </MotionConfig>
    </AdminAuthProvider>
  );
}

export default App;
