import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, KeyRound, LogOut, Palette, User } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import {
  studentService,
  type NotificationPreferences,
} from '@/services/studentService';

export function StudentSettingsPage() {
  const { theme } = useTheme();
  const { profile, signOut } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    email_notices: true,
    attendance_alerts: true,
    assignment_reminders: true,
    fee_reminders: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    studentService.getStudentProfile().then((p) => {
      if (p?.notificationPreferences) {
        setPrefs(p.notificationPreferences);
      }
    });
  }, []);

  const togglePref = (key: keyof NotificationPreferences) => {
    setSaveMsg('');
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSavePrefs = async () => {
    setSaving(true);
    const res = await studentService.updateNotificationPreferences(prefs);
    setSaving(false);
    setSaveMsg(res.message);
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage profile, password, theme, notification preferences, and session"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Student Profile</CardTitle>
            </div>
            <CardDescription>
              {profile?.fullName} • {profile?.enrollmentNumber || profile?.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-sm text-[var(--text-secondary)]">View academic profile</span>
            <Link to="/student/profile">
              <Button variant="secondary" size="sm">Open Profile</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Theme Selection</CardTitle>
            </div>
            <CardDescription>
              Active: {theme === 'dark' ? 'Dark Mode (Black + Lime Green)' : 'Light Mode (White + Coastal Red)'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Switch theme</span>
            <ThemeToggle showLabel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Notification Preferences</CardTitle>
            </div>
            <CardDescription>Choose which academic alerts you receive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(
              [
                ['email_notices', 'Campus & Exam Notices'],
                ['attendance_alerts', 'Low Attendance Alerts (< 75%)'],
                ['assignment_reminders', 'Assignment Due Reminders'],
                ['fee_reminders', 'Fee & Scholarship Deadlines'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between text-sm cursor-pointer"
              >
                <span className="text-[var(--text-secondary)]">{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={() => togglePref(key)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
              </label>
            ))}

            {saveMsg && <p className="text-xs text-[var(--color-primary)]">{saveMsg}</p>}

            <Button size="sm" onClick={handleSavePrefs} isLoading={saving}>
              Save Preferences
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Password & Session</CardTitle>
            </div>
            <CardDescription>Change your password or sign out of BIST Campus Connect</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Link to="/reset-password">
              <Button variant="secondary" size="sm">Change Password</Button>
            </Link>
            <Button variant="danger" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
