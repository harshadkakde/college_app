import { Link } from 'react-router-dom';
import { KeyRound, LogOut, Palette } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';

export function FacultySettingsPage() {
  const { profile, signOut } = useAuth();

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Faculty Settings"
        subtitle={`${profile?.fullName ?? 'Faculty'} • ${profile?.facultyId ?? profile?.email ?? ''}`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Theme Preference</CardTitle>
            </div>
            <CardDescription>
              Switch between Light Mode (Coastal Red) and Dark Mode (Lime Green)
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Active Theme</span>
            <ThemeToggle showLabel />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Password & Session</CardTitle>
            </div>
            <CardDescription>
              Manage your institutional faculty credentials
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Link to="/reset-password">
              <Button variant="secondary" size="sm">
                Reset Password
              </Button>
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
