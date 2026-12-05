import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export function WelcomePage() {
  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--nav-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2.5">
            <ThemeToggle showLabel />
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl space-y-5"
        >
          <Badge variant="primary" className="px-3 py-1 text-xs">
            <Building2 className="h-3.5 w-3.5" />
            Bansal Institute of Science and Technology, Bhopal
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Your Campus Academic Hub,{' '}
            <span className="text-[var(--color-primary)]">Reimagined.</span>
          </h1>

          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            BIST Campus Connect brings attendance tracking, RGPV syllabus, subject notes,
            fees, scholarships, assignments, and official campus notices into one unified
            experience for students and faculty.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/login/student">
              <Button size="lg">
                <GraduationCap className="h-4 w-4" />
                Student Login
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login/faculty">
              <Button variant="secondary" size="lg">
                <Users className="h-4 w-4" />
                Faculty Login
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Portal Cards — Public: Student & Faculty Only */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 grid gap-4 sm:grid-cols-2"
        >
          <Card interactive className="flex flex-col justify-between">
            <CardContent className="p-6 space-y-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Student Portal</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Sign in with your RGPV Enrollment Number for attendance, notes, fees, and syllabus.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to="/login/student">
                  <Button size="sm">Login</Button>
                </Link>
                <Link to="/register/student">
                  <Button variant="outline" size="sm">Register</Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card interactive className="flex flex-col justify-between">
            <CardContent className="p-6 space-y-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Faculty Portal</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Manage class attendance, upload unit notes, publish notices, and guide students.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to="/login/faculty">
                  <Button size="sm">Login</Button>
                </Link>
                <Link to="/register/faculty">
                  <Button variant="outline" size="sm">Register</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>

      <footer className="pb-safe border-t border-[var(--border-subtle)] py-5 text-center text-xs text-[var(--text-muted)]">
        BIST Campus Connect • Phase 1 Foundation • Supabase Integration Ready
      </footer>
    </div>
  );
}
