import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Top Bar */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--nav-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus-visible:rounded-xl">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle showLabel />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Institutional Context Panel (desktop) */}
          <motion.section
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:col-span-5 lg:flex lg:flex-col lg:gap-6"
          >
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Bansal Institute of Science & Technology, Bhopal</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] xl:text-4xl">
                {title || 'Unified Academic Portal for BIST'}
              </h1>
              <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                {subtitle ||
                  'Access attendance, RGPV syllabus, academic notes, fee records, scholarships, and campus notices in one fast, installable workspace.'}
              </p>
            </div>

            <div className="grid gap-3 pt-2">
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-4">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>Supabase-Ready Architecture</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Role-based portals for Students, Faculty, and Administration with zero mock authentication.
                </p>
              </div>
            </div>
          </motion.section>

          {/* Auth Card */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="w-full lg:col-span-7"
          >
            <div className="mx-auto w-full max-w-md rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] sm:p-8">
              {children}
            </div>
          </motion.section>
        </div>
      </main>

      <footer className="pb-safe border-t border-[var(--border-subtle)] py-4 text-center text-xs text-[var(--text-muted)]">
        BIST Campus Connect • Bansal Institute of Science and Technology, Bhopal (Affiliated to RGPV)
      </footer>
    </div>
  );
}
