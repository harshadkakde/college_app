import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowLeft, BookOpen, GraduationCap } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useDemo } from '@/hooks/useDemo';

export function DemoRoleSelectPage() {
  const { resetDemoSession } = useDemo();
  const navigate = useNavigate();

  const startDemo = (role: 'student' | 'faculty') => {
    resetDemoSession();
    navigate(role === 'student' ? '/demo/student' : '/demo/faculty');
  };

  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      <header className="pt-safe border-b border-[var(--border-subtle)] bg-[var(--nav-bg)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/app/login">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" /> App Login
              </Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="space-y-6"
        >
          <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--color-primary)] mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-bold text-[var(--color-primary)]">
                DEMO MODE — SAMPLE DATA ONLY
              </p>
              <p className="text-[var(--text-secondary)]">
                Explore BIST Campus Connect safely with fictional sample data. No real student or
                faculty records are accessed, and no account is required.
              </p>
            </div>
          </div>

          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold sm:text-3xl">Select a Demo Experience</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Choose which role interface you want to preview.
            </p>
          </div>

          {/* Two Demo Options ONLY: Student Demo and Faculty Demo */}
          <div className="grid gap-5 sm:grid-cols-2">
            <Card interactive>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <Badge variant="primary">Student Demo</Badge>
                </div>
                <div>
                  <h2 className="text-lg font-bold">Student Portal Demo</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Preview sample attendance charts, study materials, notices, assignments,
                    academic calendar, fees, and scholarships.
                  </p>
                </div>
                <Button className="w-full" onClick={() => startDemo('student')}>
                  Launch Student Demo
                </Button>
              </CardContent>
            </Card>

            <Card interactive>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <Badge variant="primary">Faculty Demo</Badge>
                </div>
                <div>
                  <h2 className="text-lg font-bold">Faculty Portal Demo</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Preview sample classes, student roster, simulated attendance marking, study
                    materials, notices, assignments, and analytics.
                  </p>
                </div>
                <Button className="w-full" onClick={() => startDemo('faculty')}>
                  Launch Faculty Demo
                </Button>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
