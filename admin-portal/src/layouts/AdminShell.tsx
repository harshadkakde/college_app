import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Shield,
  Users,
  UserCheck,
  Workflow,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { Badge, cn } from '@/components/ui/Primitives';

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

  const visibleNav = ADMIN_NAV.filter((item) => {
    if (item.superOnly) return admin?.isSuperAdmin;
    if (item.perm) return hasPermission(item.perm);
    return true;
  });

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-[var(--border-default)]">
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-[var(--border-subtle)]">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#c94c4c] text-white">
          <Shield className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="text-xs font-bold tracking-tight">BIST ADMINISTRATION</p>
          <p className="text-[11px] text-[#71717a]">Super Admin Control</p>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <div className="rounded-xl bg-[#f7f7f8] border border-[var(--border-default)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold">{admin?.fullName}</span>
            <Badge variant="primary">{admin?.isSuperAdmin ? 'SUPER ADMIN' : admin?.adminCode}</Badge>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#71717a]">{admin?.email}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {visibleNav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors',
                isActive
                  ? 'bg-[rgba(201,76,76,0.1)] text-[#c94c4c] font-semibold'
                  : 'text-[#4a4a52] hover:bg-[#f7f7f8] hover:text-[#141416]'
              )
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-3">
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#4a4a52] hover:bg-red-50 hover:text-[#c94c4c] cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#f7f7f8] text-[#141416] flex">
      <aside className="hidden lg:block lg:w-64 lg:fixed lg:inset-y-0 z-30">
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
                className="absolute top-4 right-4 z-20 p-1.5 rounded-lg bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-default)] bg-white/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-[#141416]">
              Bansal Institute of Science and Technology, Bhopal
            </span>
          </div>
          <Badge variant="neutral">Live Supabase Connected</Badge>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
