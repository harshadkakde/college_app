import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, PlayCircle, Rocket, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/Button';

interface PublicWebsiteLayoutProps {
  children: React.ReactNode;
  onOpenPolicy: (doc: 'privacy' | 'terms') => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'Students', href: '#students' },
  { label: 'Faculty', href: '#faculty' },
  { label: 'Demo', href: '#demo' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
];

export function PublicWebsiteLayout({ children, onOpenPolicy }: PublicWebsiteLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="theme-transition min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Public Website Top Navbar (No dashboard sidebar) */}
      <header className="pt-safe sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--nav-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#home" className="shrink-0">
            <BrandLogo />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Public Website Navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            <ThemeToggle />
            <Link to="/demo">
              <Button variant="outline" size="sm">
                <PlayCircle className="h-4 w-4" />
                Try Demo
              </Button>
            </Link>
            <Link to="/app/login">
              <Button size="sm">
                <Rocket className="h-4 w-4" />
                Launch Campus App
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle website menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:hidden overflow-hidden"
            >
              <nav className="grid grid-cols-2 gap-2 mb-4">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--state-hover)]"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="flex flex-col gap-2">
                <Link to="/app/login" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Launch Campus App</Button>
                </Link>
                <Link to="/demo" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Try Demo
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      {/* Institutional Website Footer (Zero Admin Links) */}
      <footer className="pb-safe border-t border-[var(--border-default)] bg-[var(--bg-surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <BrandLogo />
              <p className="text-xs text-[var(--text-muted)] pt-1">
                Bansal Institute of Science and Technology, Bhopal • Academic Technology Platform
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm text-[var(--text-secondary)]">
              <a href="#about" className="hover:text-[var(--color-primary)]">
                About
              </a>
              <a href="#features" className="hover:text-[var(--color-primary)]">
                Features
              </a>
              <a href="#faq" className="hover:text-[var(--color-primary)]">
                Help
              </a>
              <button
                type="button"
                onClick={() => onOpenPolicy('privacy')}
                className="hover:text-[var(--color-primary)] cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicy('terms')}
                className="hover:text-[var(--color-primary)] cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          </div>
          <div className="mt-8 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)] flex flex-col gap-2 sm:flex-row sm:justify-between">
            <span>© {new Date().getFullYear()} BIST Campus Connect. All rights reserved.</span>
            <span>Student & Faculty Academic Portal • Installable PWA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
