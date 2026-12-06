import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  PlayCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PublicWebsiteLayout } from '@/layouts/PublicWebsiteLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/cn';

const PLATFORM_FEATURES = [
  {
    title: 'Smart Student Dashboard',
    desc: 'Unified snapshot of attendance, upcoming assignments, recent notes, and campus events.',
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    title: 'Attendance Management',
    desc: '9-step faculty attendance workflow with duplicate protection and live student tracking.',
    icon: <CalendarCheck className="h-5 w-5" />,
  },
  {
    title: 'Digital Study Materials',
    desc: 'Unit-wise PDF, PPTX, and DOCX lecture notes delivered via private signed URLs.',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    title: 'Academic Notices',
    desc: 'Categorized college, exam, scholarship, and holiday circulars with push alerts.',
    icon: <Bell className="h-5 w-5" />,
  },
  {
    title: 'Assignments',
    desc: 'Streamlined coursework instructions, secure file submissions, and faculty grading.',
    icon: <ClipboardList className="h-5 w-5" />,
  },
  {
    title: 'Fee Information',
    desc: 'Transparent semester fee ledgers, verified payment history, and receipt downloads.',
    icon: <CreditCard className="h-5 w-5" />,
  },
  {
    title: 'Scholarship Updates',
    desc: 'Track MP Government and institutional scholarship deadlines, eligibility, and status.',
    icon: <Award className="h-5 w-5" />,
  },
  {
    title: 'Faculty Management',
    desc: 'Dedicated tools for assigned classes, subject resources, notices, and analytics.',
    icon: <Users className="h-5 w-5" />,
  },
];

const FAQS = [
  {
    q: 'How do students register on BIST Campus Connect?',
    a: 'Students register inside the Campus Application using their RGPV Enrollment Number and institutional email. The system verifies the enrollment against authorized master records and sends a 6-digit Email OTP before activation.',
  },
  {
    q: 'How do faculty members log in?',
    a: 'Faculty members register with their institutional Faculty ID and email. Once verified and approved by the institute administration, they can sign in through the Campus Application.',
  },
  {
    q: 'What is Demo Mode?',
    a: 'Demo Mode lets students, faculty, and evaluators explore both the Student and Faculty interfaces using isolated synthetic sample data—without creating an account or touching real college records.',
  },
  {
    q: 'How is student and faculty data secured?',
    a: 'All academic records are protected by PostgreSQL Row-Level Security (RLS), private storage buckets with short-lived signed URLs, and strict role-based route guards.',
  },
  {
    q: 'Can I install BIST Campus Connect on my phone or PC?',
    a: 'Yes. BIST Campus Connect is an installable Progressive Web App (PWA) supporting Windows, Android, iPhone, and tablets.',
  },
];

export function PublicWebsitePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [policyDoc, setPolicyDoc] = useState<'privacy' | 'terms' | null>(null);

  return (
    <PublicWebsiteLayout onOpenPolicy={(doc) => setPolicyDoc(doc)}>
      {/* 1. HERO SECTION */}
      <section id="home" className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36 }}
              className="lg:col-span-7 space-y-6"
            >
              <Badge variant="primary" className="px-3.5 py-1.5 text-xs">
                <Building2 className="h-3.5 w-3.5" />
                Bansal Institute of Science and Technology, Bhopal
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
                One Campus.{' '}
                <span className="text-[var(--color-primary)]">One Connected Experience.</span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                BIST Campus Connect unifies academic operations for students and faculty—bringing
                attendance tracking, RGPV syllabus, unit notes, assignments, notices, fees, and
                scholarships into one fast, installable platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/app/login">
                  <Button size="lg">
                    Launch Campus App
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="secondary" size="lg">
                    Explore Features
                  </Button>
                </a>
                <Link to="/demo">
                  <Button variant="outline" size="lg">
                    <PlayCircle className="h-4 w-4" />
                    Try Demo
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Illustrative Campus Platform Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-[var(--card-border)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--card-shadow)] space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Platform Architecture
                  </span>
                  <Badge variant="success">PWA Ready</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Student Portal', value: '11+ Modules', icon: <GraduationCap className="h-4 w-4" /> },
                    { label: 'Faculty Suite', value: '9-Step Attendance', icon: <BookOpen className="h-4 w-4" /> },
                    { label: 'Data Security', value: 'Row-Level Security', icon: <ShieldCheck className="h-4 w-4" /> },
                    { label: 'Cross-Device', value: 'PC • iOS • Android', icon: <LayoutDashboard className="h-4 w-4" /> },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-2"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                        {item.icon}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">{item.label}</p>
                      <p className="text-sm font-bold">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT SECTION */}
      <section id="about" className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <Badge variant="neutral">About the Platform</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Built for Modern Academic Coordination at BIST Bhopal
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              BIST Campus Connect replaces fragmented spreadsheets, notice boards, and messaging
              groups with a single institutional workspace. Students stay informed on attendance,
              syllabus, and deadlines, while faculty manage classes, notes, and evaluations with
              structured accountability.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Why It Exists',
                text: 'To give every student and faculty member a reliable, mobile-first portal for daily academic workflows.',
              },
              {
                title: 'How It Connects',
                text: 'Faculty attendance sessions, study materials, and notices sync securely to enrolled students in real time.',
              },
              {
                title: 'Core Objectives',
                text: 'Transparency in attendance, fast access to RGPV resources, and strict role-based data protection.',
              },
            ].map((item) => (
              <Card key={item.title}>
                <CardContent className="p-6 space-y-2">
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURES SECTION */}
      <section id="features" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <Badge variant="primary">Platform Capabilities</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything Required for Campus Academics
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Purpose-built modules designed around BIST Bhopal and RGPV academic workflows.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_FEATURES.map((f) => (
              <Card key={f.title} interactive>
                <CardContent className="p-5 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    {f.icon}
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FOR STUDENTS & 5. FOR FACULTY */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-14">
          <div id="students" className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <Badge variant="primary">For Students</Badge>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Track Attendance, Notes, Fees & RGPV Syllabus in One Place
              </h2>
              <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                {[
                  'Subject-wise attendance percentages with 75% RGPV eligibility tracking',
                  'Unit-wise PDF/PPTX/DOCX notes and verified RGPV syllabus links',
                  'Assignment submission status, faculty feedback, and deadline calendar',
                  'Transparent fee ledger, receipts, and scholarship tracking',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/app/login">
                  <Button size="sm">Student App Login</Button>
                </Link>
                <Link to="/demo/student">
                  <Button variant="outline" size="sm">Preview Student Demo</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                      Illustrative Student Preview
                    </span>
                    <Badge variant="success">Sample View</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3.5">
                      <p className="text-xs text-[var(--text-muted)]">Attendance</p>
                      <p className="text-xl font-bold text-[var(--color-primary)]">86%</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3.5">
                      <p className="text-xs text-[var(--text-muted)]">RGPV Subjects</p>
                      <p className="text-xl font-bold">5 Active</p>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Launch Demo Mode to interact with full sample attendance charts, notes, and
                    assignments.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div id="faculty" className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                      Illustrative Faculty Preview
                    </span>
                    <Badge variant="primary">9-Step Workflow</Badge>
                  </div>
                  <div className="space-y-2 text-xs text-[var(--text-secondary)]">
                    <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3 flex justify-between">
                      <span>1. Select Session, Branch & Subject</span>
                      <span className="font-semibold text-[var(--color-primary)]">Scoped</span>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3 flex justify-between">
                      <span>2. Mark Present / Absent / Leave</span>
                      <span className="font-semibold text-[var(--color-primary)]">Audited</span>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3 flex justify-between">
                      <span>3. Export CSV / PDF Reports</span>
                      <span className="font-semibold text-[var(--color-primary)]">Instant</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
              <Badge variant="primary">For Faculty</Badge>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Streamlined Attendance, Notes Publishing & Class Analytics
              </h2>
              <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                {[
                  'Scoped strictly to your assigned subjects, branches, and semesters',
                  'Duplicate-proof attendance sessions with authorized correction logs',
                  'Upload and manage unit notes, syllabus PDFs, and assignments',
                  'Department-wise and subject-wise attendance analytics',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/app/login">
                  <Button size="sm">Faculty App Login</Button>
                </Link>
                <Link to="/demo/faculty">
                  <Button variant="outline" size="sm">Preview Faculty Demo</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. DEMO PREVIEW SECTION */}
      <section id="demo" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[var(--card-border)] bg-[var(--bg-surface-elevated)] p-8 sm:p-12 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <Badge variant="primary">Interactive Demo Mode</Badge>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Explore BIST Campus Connect Without an Account
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                Try the Student Demo or Faculty Demo with isolated, fictional sample data. Filter
                notes, test simulated attendance marking, and inspect charts—zero real college
                records are accessed or modified.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/demo">
                <Button size="lg">
                  <PlayCircle className="h-4 w-4" />
                  Try Demo
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ SECTION */}
      <section id="faq" className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <Badge variant="neutral">
              <HelpCircle className="h-3.5 w-3.5" /> Help & FAQ
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform',
                        isOpen && 'rotate-180'
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm leading-relaxed text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-3">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. CONTACT / SUPPORT SECTION */}
      <section id="contact">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Card>
            <CardContent className="p-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2 max-w-xl">
                <Badge variant="neutral">Institutional Support</Badge>
                <h2 className="text-2xl font-bold">
                  Bansal Institute of Science and Technology, Bhopal
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  For enrollment master record updates, faculty account approvals, or academic
                  support, please contact your respective Department Coordinator or the BIST
                  Academic Office through official institutional channels.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/app/login">
                  <Button>Open Campus App</Button>
                </Link>
                <Link to="/demo">
                  <Button variant="outline">Launch Demo</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Privacy & Terms Modal */}
      <Modal
        open={Boolean(policyDoc)}
        onClose={() => setPolicyDoc(null)}
        title={policyDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
        description="BIST Campus Connect — Bansal Institute of Science and Technology, Bhopal"
      >
        {policyDoc === 'privacy' ? (
          <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              Academic records, attendance logs, and study materials are stored securely using
              PostgreSQL Row-Level Security (RLS). Students can access only their own records;
              faculty access only their assigned subjects and classes.
            </p>
            <p>
              Demo Mode uses isolated synthetic sample data and never accesses or stores real
              institutional records.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              BIST Campus Connect is intended for authorized students and faculty of Bansal
              Institute of Science and Technology, Bhopal. Unauthorized access attempts are logged
              and rejected.
            </p>
          </div>
        )}
      </Modal>
    </PublicWebsiteLayout>
  );
}
