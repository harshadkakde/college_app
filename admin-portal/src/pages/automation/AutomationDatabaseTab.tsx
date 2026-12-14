import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import {
  automationService,
  type BackupVerificationRow,
  type DbHealthReport,
  type MigrationPlanRow,
} from '@/services/automationService';
import { analyzeMigrationSql, type MigrationAnalysis } from '@/services/migrationAnalyzer';

export function AutomationDatabaseTab({
  onRunHealthWorkflow,
}: {
  onRunHealthWorkflow: () => Promise<void>;
}) {
  const { admin } = useAdminAuth();
  const [report, setReport] = useState<DbHealthReport | null>(null);
  const [plans, setPlans] = useState<MigrationPlanRow[]>([]);
  const [backups, setBackups] = useState<BackupVerificationRow[]>([]);
  const [loading, setLoading] = useState(false);

  // 10-step Migration Workflow state
  const [version, setVersion] = useState('202612100003');
  const [filename, setFilename] = useState('custom_migration.sql');
  const [sqlText, setSqlText] = useState('');
  const [analysis, setAnalysis] = useState<MigrationAnalysis | null>(null);
  const [backupLabel, setBackupLabel] = useState('');
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    const [h, p, b] = await Promise.all([
      automationService.getDatabaseHealthReport(),
      automationService.listMigrationPlans(),
      automationService.listBackupVerifications(),
    ]);
    setReport(h);
    setPlans(p);
    setBackups(b);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAnalyzeSql = async () => {
    if (!sqlText.trim()) return;
    const existing = (report?.tables ?? []).map((t) => t.table_name);
    const res = await analyzeMigrationSql(sqlText, existing);
    setAnalysis(res);
  };

  const handleSubmitPlan = async () => {
    if (!analysis) return;
    const res = await automationService.submitMigrationPlan({
      version,
      filename,
      checksum: analysis.checksumSha256,
      sqlPreview: sqlText,
      expectedTables: analysis.expectedTables,
      destructiveStatements: analysis.destructiveStatements,
      driftNotes: analysis.driftNotes,
    });
    setMsg(res.message || '');
    if (res.ok) {
      setSqlText('');
      setAnalysis(null);
      await loadAll();
    }
  };

  const handleVerifyBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupLabel.trim()) return;
    const res = await automationService.recordBackupVerification(
      backupLabel.trim(),
      'Verified via Admin Database Manager',
      report
    );
    setMsg(res.message || '');
    setBackupLabel('');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[rgba(201,76,76,0.1)] text-[#c94c4c]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Database Health, Schema Drift & Migration Center</h3>
            <p className="text-xs text-[#71717a]">
              Verifies actual <code>public</code> tables, missing tables, RLS policies, and storage buckets.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={loadAll} isLoading={loading}>
            <RefreshCw className="h-3.5 w-3.5" /> Inspect Live Schema
          </Button>
          <Button size="sm" onClick={onRunHealthWorkflow}>
            Run Audited Health Job
          </Button>
        </div>
      </Card>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs font-medium">{msg}</div>}

      {report ? (
        <div className="space-y-4">
          <div className="grid gap-3.5 grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-[11px] text-[#71717a] uppercase font-semibold">Connectivity</p>
              <p className="text-xl font-bold text-emerald-600 mt-1">
                {report.connected ? `Healthy (${report.latency_ms ?? 0}ms)` : 'Offline'}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[#71717a] uppercase font-semibold">Public Tables</p>
              <p className="text-xl font-bold mt-1">{report.public_table_count}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[#71717a] uppercase font-semibold">RLS Policies</p>
              <p className="text-xl font-bold mt-1">
                {report.rls_enabled_count}/{report.public_table_count} ({report.rls_policy_count ?? 0} rules)
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[#71717a] uppercase font-semibold">Storage Buckets</p>
              <p className="text-xl font-bold mt-1">{report.storage_buckets?.length ?? 0} Private</p>
            </Card>
          </div>

          {(report.missing_tables?.length ?? 0) > 0 && (
            <Card className="p-4 border-red-200 bg-red-50 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-red-700">
                <AlertTriangle className="h-4 w-4" />
                <span>Missing Expected Tables Detected ({report.missing_tables?.length}):</span>
              </div>
              <p className="text-xs font-mono text-red-700">
                {report.missing_tables?.join(', ')}
              </p>
            </Card>
          )}

          {(report.storage_buckets?.length ?? 0) > 0 && (
            <Card className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <HardDrive className="h-4 w-4 text-[#c94c4c]" />
                <span>Storage Bucket Health</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.storage_buckets?.map((b) => (
                  <Badge key={b.id} variant={b.public ? 'danger' : 'success'}>
                    {b.id} ({b.public ? 'PUBLIC!' : 'Private'})
                  </Badge>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-5 text-xs text-[#71717a]">
          Connect live Supabase credentials in <code>admin-portal/.env.local</code> to inspect live schema, missing tables, and storage health.
        </Card>
      )}

      {/* 10-Step Safe Migration Preview & Approval Workflow */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 p-5 space-y-3">
          <h4 className="text-sm font-bold">Steps 1–7: Analyze & Submit Migration Plan</h4>
          <div className="grid grid-cols-2 gap-2">
            <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="Version" className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs" />
            <input value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="Filename.sql" className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs" />
          </div>
          <textarea
            rows={5}
            value={sqlText}
            onChange={(e) => {
              setSqlText(e.target.value);
              setAnalysis(null);
            }}
            placeholder="Paste SQL migration to inspect for destructive statements & schema drift..."
            className="w-full rounded-xl border border-[#d4d4d8] p-3 font-mono text-xs"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={handleAnalyzeSql}>
              Analyze & Preview
            </Button>
            {analysis && (
              <Button size="sm" onClick={handleSubmitPlan}>
                Request Super Admin Approval
              </Button>
            )}
          </div>

          {analysis && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[#f7f7f8] p-3 space-y-1.5 text-xs">
              <p><strong>SHA-256:</strong> <code>{analysis.checksumSha256.slice(0, 16)}...</code></p>
              <p><strong>Drift Check:</strong> {analysis.driftNotes}</p>
              {analysis.hasDestructiveSql ? (
                <p className="text-red-600 font-bold">
                  Destructive SQL Detected: {analysis.destructiveStatements.join(', ')}
                </p>
              ) : (
                <p className="text-emerald-700 font-semibold">No destructive SQL detected.</p>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6 p-5 space-y-4">
          <h4 className="text-sm font-bold">Steps 8–10: Migration Approval & History ({plans.length})</h4>
          <div className="space-y-2.5 max-h-56 overflow-y-auto">
            {plans.map((p) => (
              <div key={p.id} className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{p.version} • {p.filename}</span>
                  <Badge variant={p.status === 'approved' || p.status === 'executed' ? 'success' : p.status === 'rejected' ? 'danger' : 'warning'}>
                    {p.status}
                  </Badge>
                </div>
                {p.has_destructive_sql && (
                  <p className="text-red-600 font-semibold">Destructive: {p.destructive_statements.join(', ')}</p>
                )}
                {p.status === 'pending_approval' && admin?.isSuperAdmin && (
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" onClick={async () => { await automationService.decideMigrationPlan(p.id, 'approved'); await loadAll(); }}>
                      <Check className="h-3 w-3" /> Approve
                    </Button>
                    <Button size="sm" variant="danger" onClick={async () => { await automationService.decideMigrationPlan(p.id, 'rejected'); await loadAll(); }}>
                      <X className="h-3 w-3" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
            <h5 className="text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#c94c4c]" /> Backup Verification Log ({backups.length})
            </h5>
            <form onSubmit={handleVerifyBackup} className="flex gap-2">
              <input value={backupLabel} onChange={(e) => setBackupLabel(e.target.value)} placeholder="Backup snapshot label..." className="h-9 flex-1 rounded-xl border border-[#d4d4d8] px-3 text-xs" required />
              <Button type="submit" size="sm" variant="secondary">Record Check</Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
