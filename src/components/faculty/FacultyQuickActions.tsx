import { Link } from 'react-router-dom';
import { BarChart3, CalendarCheck, ClipboardList, FileUp, Megaphone, Users } from 'lucide-react';

const QUICK_ACTIONS = [
  {
    label: 'Mark Attendance',
    desc: 'Record today’s lecture',
    to: '/faculty/attendance',
    icon: <CalendarCheck className="h-4 w-4" />,
    primary: true,
  },
  {
    label: 'Upload Notes',
    desc: 'PDF, PPT or DOCX',
    to: '/faculty/notes',
    icon: <FileUp className="h-4 w-4" />,
  },
  {
    label: 'Post Notice',
    desc: 'Class or dept alert',
    to: '/faculty/notices',
    icon: <Megaphone className="h-4 w-4" />,
  },
  {
    label: 'Assignments',
    desc: 'Create & grade',
    to: '/faculty/assignments',
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    label: 'Students',
    desc: 'Roster & records',
    to: '/faculty/students',
    icon: <Users className="h-4 w-4" />,
  },
  {
    label: 'Analytics',
    desc: 'Attendance trends',
    to: '/faculty/analytics',
    icon: <BarChart3 className="h-4 w-4" />,
  },
];

export function FacultyQuickActions() {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
      {QUICK_ACTIONS.map((action) => (
        <Link
          key={action.to}
          to={action.to}
          className={
            action.primary
              ? 'flex flex-col justify-between rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)] p-3.5 transition-colors hover:bg-[var(--color-primary-soft-hover)]'
              : 'flex flex-col justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 transition-colors hover:border-[var(--color-primary)]/50'
          }
        >
          <div className="flex items-center justify-between">
            <span
              className={
                action.primary ? 'text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'
              }
            >
              {action.icon}
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-[var(--text-primary)]">{action.label}</p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">{action.desc}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
