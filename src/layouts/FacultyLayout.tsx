import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu } from 'lucide-react';
import { FacultyHeader } from '@/components/faculty/FacultyHeader';
import { FacultySidebar } from '@/components/faculty/FacultySidebar';
import { useAuth } from '@/hooks/useAuth';
import type { ShellNavItem } from '@/layouts/DashboardShell';
import { cn } from '@/utils/cn';

interface FacultyLayoutProps {
  userName: string;
  userMeta: string;
  navItems: ShellNavItem[];
  noticesPath?: string;
}

export function FacultyLayout({
  userName,
  userMeta,
  navItems,
  noticesPath = '/faculty/notices',
}: FacultyLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const { signOut } = useAuth();

  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      {/* Desktop Workspace Sidebar */}
      <aside
        aria-label="Faculty workspace sidebar"
        className={cn(
          'hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-[var(--border-default)] transition-[width] duration-200',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        )}
      >
        <FacultySidebar
          userName={userName}
          userMeta={userMeta}
          navItems={navItems}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onSignOut={signOut}
        />
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[85vw] border-r border-[var(--border-default)] shadow-2xl"
            >
              <FacultySidebar
                userName={userName}
                userMeta={userMeta}
                navItems={navItems}
                collapsed={false}
                onToggleCollapse={() => {}}
                onCloseMobile={() => setDrawerOpen(false)}
                onSignOut={signOut}
                mobile
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding] duration-200',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        )}
      >
        <FacultyHeader
          userName={userName}
          noticesPath={noticesPath}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </AnimatePresence>
        </main>

        {/* Mobile Compact Productivity Bar */}
        {mobilePrimaryItems.length > 0 && (
          <nav
            aria-label="Faculty mobile navigation"
            className="pb-safe fixed inset-x-0 bottom-0 z-20 flex h-16 items-center justify-around border-t border-[var(--border-default)] bg-[var(--nav-bg)] px-2 backdrop-blur-md lg:hidden"
          >
            {mobilePrimaryItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path.split('/').length <= 2}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium',
                    isActive
                      ? 'text-[var(--color-primary)] font-semibold'
                      : 'text-[var(--text-muted)]'
                  )
                }
              >
                {item.icon}
                <span className="truncate max-w-[68px]">{item.label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
