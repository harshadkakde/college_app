import { useState } from 'react';
import { Building2, FileSpreadsheet, Lock, ShieldAlert, Upload, Users, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  csvImportService,
  type CsvImportEntity,
  type CsvImportReport,
} from '@/services/csvImportService';

export function AdminDashboardPage() {
  const [entity, setEntity] = useState<CsvImportEntity>('students');
  const [csvText, setCsvText] = useState(
    'enrollment_number,institutional_email,full_name,branch_code,semester\n0112CS231099,0112cs231099@bistbhopal.ac.in,Sample Student,CSE,5'
  );
  const [report, setReport] = useState<CsvImportReport | null>(null);
  const [importing, setImporting] = useState(false);

  const handleValidateAndImport = async () => {
    setImporting(true);
    const res = await csvImportService.executeImport(entity, csvText);
    setImporting(false);
    setReport(res);
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Institutional Admin Console"
        subtitle="Server-verified governance for Bansal Institute of Science and Technology, Bhopal"
        action={<Badge variant="primary">RLS & Admin RPC Active</Badge>}
      />

      <Card className="border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)]">
        <CardContent className="p-5 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0 text-[var(--color-primary)] mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Server-Side Authorization Enforced</h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              All admin mutations (faculty approvals, CSV master imports, and audit log reads) are
              protected by PostgreSQL Row-Level Security (`public.is_admin()`).
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Departments"
          value={6}
          hint="CSE, IT, EC, ME, CE, AI&ML"
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          label="Enrolled Students"
          value="2,480"
          hint="RGPV Active Roster"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Fee Collection"
          value="₹8.4 Cr"
          hint="Academic Year 2026–27"
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label="Security Policy"
          value="Enforced"
          hint="20 Tables • 6 Private Buckets"
          icon={<Lock className="h-5 w-5" />}
        />
      </div>

      {/* Validated CSV Import Facility */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[var(--color-primary)]" />
            <CardTitle>Validated CSV Master Import</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={entity}
              onChange={(e) => {
                setEntity(e.target.value as CsvImportEntity);
                setReport(null);
              }}
              className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm focus:border-[var(--input-focus-border)] focus:outline-none"
            >
              <option value="students">Student Master Records</option>
              <option value="faculty">Faculty Records</option>
              <option value="departments">Departments</option>
              <option value="branches">Branches</option>
              <option value="subjects">Subjects</option>
              <option value="faculty_subjects">Faculty Allocations</option>
            </select>
            <Button size="sm" onClick={handleValidateAndImport} isLoading={importing}>
              <Upload className="h-4 w-4" />
              Validate & Import CSV
            </Button>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--input-focus-border)] focus:outline-none"
          />

          {report && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-4 space-y-2 text-xs">
              <p className="font-semibold">{report.message}</p>
              <p className="text-[var(--text-secondary)]">
                Total: {report.totalRows} • Valid: {report.validRows} • Duplicates:{' '}
                {report.duplicates.length} • Errors: {report.errors.length}
              </p>
              {report.errors.length > 0 && (
                <ul className="list-disc pl-5 text-[var(--status-danger)] space-y-1">
                  {report.errors.map((err, i) => (
                    <li key={i}>
                      Row {err.row}: {err.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
