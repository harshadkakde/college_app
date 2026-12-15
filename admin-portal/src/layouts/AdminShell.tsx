import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Settings,
  Shield,
  Users,
  UserCheck,
  Workflow,
  X,
} from 'lucide-react';
import { AdminTopBar } from '@/components/admin/AdminTopBar';
import { Badge, cn } from '@/components/ui/Primitives';
import { useAdminAuth } from '@/hooks/useAdminAuth';

interface NavEntry {
  label: string;
  path: string;
  icon: React.ReactNode;
  perm?: string;
  superOnly?: boolean;
}

const ADMIN_NAV: NavEntry[] = [
  { label: 'Master Dashboard', path: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Automation Center', path: '/automation', icon: <Workflow className="h-4 w-4" /> },
  { label: 'Registration Approvals', path: '/approvals', icon: <CheckSquare className="h-4 w-4" />, perm: 'academic_admin' },
  { label: 'Student Management', path: '/students', icon: <Users className="h-4 w-4" />, perm: 'academic_admin' },
  { label: 'Faculty Management', path: '/faculty', icon: <UserCheck className="h-4 w-4" />, perm: 'academic_admin' },
  { label: 'Academic Structure', path: '/academics', icon: <BookOpen className="h-4 w-4" />, perm: 'academic_admin' },
  { label: 'Attendance Control', path: '/attendance', icon: <CalendarCheck className="h-4 w-4" />, perm: 'attendance_admin' },
  { label: 'Notes & Materials', path: '/materials', icon: <FileText className="h-4 w-4" />, perm: 'content_admin' },
  { label: 'Notice Control', path: '/notices', icon: <Megaphone className="h-4 w-4" />, perm: 'content_admin' },
  { label: 'Fees & Scholarships', path: '/finance', icon: <Award className="h-4 w-4" />, perm: 'finance_admin' },
  { label: 'Notifications', path: '/notifications', icon: <Bell className="h-4 w-4" /> },
  { label: 'Audit Logs', path: '/audit-logs', icon: <FileText className="h-4 w-4" /> },
  { label: 'Admin Roles & Access', path: '/admins', icon: <Shield className="h-4 w-4" />, superOnly: true },
  { label: 'Global Settings', path: '/settings', icon: <Settings className="h-4 w-4" />, superOnly: true },
];

export function AdminShell() {
  const { admin, hasPermission, signOut } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const visibleNav = ADMIN_NAV.filter((item) => {
    if (item.superOnly) return admin?.isSuperAdmin;
    if (item.perm) return hasPermission(item.perm);
    return true;
  });

  const activeNav = ADMIN_NAV.find((item) => location.pathname.startsWith(item.path));

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => {
    const isCompact = !mobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)] border-r border-[var(--border-default)]">
        <div
          className={cn(
            'flex h-16 items-center border-b border-[var(--border-default)] px-4',
            isCompact ? 'justify-center' : 'justify-between gap-2'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-[#c94c4c] text-white flex items-center justify-center shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight">BIST ADMIN</p>
                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                  Enterprise Portal
                </p>
              </div>
            )}
          </div>

          {!mobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {!isCompact && (
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">{admin?.fullName}</span>
              <Badge variant={admin?.isSuperAdmin ? 'primary' : 'neutral'}>
                {admin?.isSuperAdmin ? 'Super Admin' : 'Admin'}
              </Badge>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 font-mono">
              {admin?.adminCode} · {admin?.email}
            </p>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {visibleNav.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setDrawerOpen(false)}
              title={isCompact ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-xl text-[13px] font-medium transition-colors',
                  isCompact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2',
                  isActive
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                )
              }
            >
              <span className="shrink-0">{item.icon}</span>
              {!isCompact && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-2.5 border-t border-[var(--border-default)]">
          <button
            type="button"
            onClick={() => signOut()}
            title="Sign Out"
            className={cn(
              'flex w-full items-center rounded-xl text-[13px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)] cursor-pointer transition-colors',
              isCompact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      <aside
        aria-label="Enterprise admin sidebar"
        className={cn(
          'hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 z-30 transition-[width] duration-200',
          collapsed ? 'lg:w-[74px]' : 'lg:w-64'
        )}
      >
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/45"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22 }}
              className="relative z-10 h-full w-72"
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin navigation"
                className="absolute top-4 right-4 z-20 p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent mobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-[padding] duration-200',
          collapsed ? 'lg:pl-[74px]' : 'lg:pl-64'
        )}
      >
        <AdminTopBar
          pageTitle={activeNav?.label || 'Administration'}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
