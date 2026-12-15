import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import {
  monitoringService,
  type AppErrorLogRow,
  type ApprovalHistoryItem,
  type EndpointProbeResult,
  type MonitoringIncident,
  type SystemMonitoringSnapshot,
} from '@/services/monitoringService';

export function AutomationMonitoringTab() {
  const [snapshot, setSnapshot] = useState<SystemMonitoringSnapshot | null>(null);
  const [probe, setProbe] = useState<EndpointProbeResult | null>(null);
  const [incidents, setIncidents] = useState<MonitoringIncident[]>([]);
  const [approvals, setApprovals] = useState<ApprovalHistoryItem[]>([]);
  const [errors, setErrors] = useState<AppErrorLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    const [snap, pr, inc, app, errs] = await Promise.all([
      monitoringService.getSnapshot(),
      monitoringService.probeLiveEndpoints(),
      monitoringService.listIncidents(),
      monitoringService.listApprovalHistory(),
      monitoringService.listErrorLogs(),
    ]);
    setSnapshot(snap);
    setProbe(pr);
    setIncidents(inc);
    setApprovals(app);
    setErrors(errs);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleIncident = async (id: string, status: 'acknowledged' | 'resolved') => {
    const res = await monitoringService.updateIncident(id, status);
    setMsg(res.message || '');
    await loadAll();
  };

  const downloadReport = (format: 'csv' | 'json') => {
    const content =
      format === 'csv'
        ? monitoringService.buildOperationalReportCsv({ snapshot, incidents, approvals, errors })
        : JSON.stringify({ generatedAt: new Date().toISOString(), snapshot, probe, incidents, approvals, errors }, null, 2);
    const blob = new Blob([content], { type: format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bist-operational-report-${new Date().toISOString().slice(0, 10)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">System Health, Security Monitoring & Operational Reports</h2>
          <p className="text-xs text-[#71717a]">
            Live uptime, API/Auth/DB/Storage health, RLS coverage, incident history, approvals, and error telemetry
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={loadAll} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Health
          </Button>
          <Button size="sm" variant="secondary" onClick={() => downloadReport('csv')}>
            <Download className="h-3.5 w-3.5" /> Export CSV Report
          </Button>
          <Button size="sm" onClick={() => downloadReport('json')}>
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        </div>
      </div>

      {msg && <div className="rounded-xl border border-[var(--border-default)] bg-white px-4 py-2 text-xs">{msg}</div>}

      {/* Top 4 System Health Cards */}
      <div className="grid gap-3.5 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#71717a]">API & Auth Health</span>
            <Activity className="h-4 w-4 text-[#c94c4c]" />
          </div>
          <p className="mt-1 text-lg font-bold">
            {probe?.apiHealthy && probe?.authHealthy ? 'Operational' : 'Degraded'}
          </p>
          <p className="text-[11px] text-[#71717a]">API Latency: {probe?.apiLatencyMs ?? 0} ms</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#71717a]">Database & RLS</span>
            <Database className="h-4 w-4 text-[#c94c4c]" />
          </div>
          <p className="mt-1 text-lg font-bold">
            {snapshot ? `${snapshot.database.rls_enabled_tables}/${snapshot.database.public_tables} RLS` : '—'}
          </p>
          <p className="text-[11px] text-[#71717a]">
            {snapshot ? `${snapshot.database.rls_policies} policies • ${snapshot.database.latency_ms} ms` : 'Loading...'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#71717a]">Storage & Backups</span>
            <HardDrive className="h-4 w-4 text-[#c94c4c]" />
          </div>
          <p className="mt-1 text-lg font-bold">
            {snapshot ? `${snapshot.storage.private_buckets}/${snapshot.storage.bucket_count} Private` : '—'}
          </p>
          <p className="text-[11px] text-[#71717a]">
            Backup: {snapshot?.backups.latest_label ?? 'Not verified yet'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#71717a]">Incidents & Errors (24h)</span>
            <ShieldAlert className="h-4 w-4 text-[#c94c4c]" />
          </div>
          <p className="mt-1 text-lg font-bold">
            {snapshot ? `${snapshot.incidents.open_count} Open • ${snapshot.errors_24h} Errors` : '—'}
          </p>
          <p className="text-[11px] text-[#71717a]">
            Auth failures (24h): {snapshot?.auth.auth_failures_24h ?? 0}
          </p>
        </Card>
      </div>

      {/* Role & Deployment Health Summary */}
      {snapshot && (
        <div className="grid gap-4 lg:grid-cols-3 text-xs">
          <Card className="p-4 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Role Permission Audit</p>
            <p className="text-[#71717a]">Active Students: <strong>{snapshot.auth.active_students}</strong> • Active Faculty: <strong>{snapshot.auth.active_faculty}</strong></p>
            <p className="text-[#71717a]">Active Admins: <strong>{snapshot.auth.active_admins}</strong> • Super Admins: <strong>{snapshot.auth.super_admins}</strong></p>
            <p className="text-[#71717a]">Pending Faculty Approvals: <strong>{snapshot.auth.pending_faculty}</strong></p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <p className="font-bold">Workflow Health</p>
            <p className="text-[#71717a]">Total Runs: <strong>{snapshot.workflows.total_executions}</strong> • Completed: <strong>{snapshot.workflows.completed_executions}</strong></p>
            <p className="text-[#71717a]">Pending Approval: <strong>{snapshot.workflows.pending_approval}</strong> • Failed: <strong className="text-red-600">{snapshot.workflows.failed_executions}</strong></p>
          </Card>
          <Card className="p-4 space-y-1.5">
            <p className="font-bold">Deployment Health</p>
            <p className="text-[#71717a]">Total Releases: <strong>{snapshot.deployments.total_releases}</strong> • Failed: <strong className="text-red-600">{snapshot.deployments.failed_deployments}</strong></p>
            <p className="text-[#71717a]">Latest Commit: <code className="font-mono">{snapshot.deployments.latest_commit ?? 'None'}</code> ({snapshot.deployments.latest_status ?? 'manual'})</p>
          </Card>
        </div>
      )}

      {/* Security Incident History & Approval History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#c94c4c]" /> Security & Operational Incident History ({incidents.length})
          </h3>
          {incidents.length === 0 ? (
            <p className="text-xs text-[#71717a]">No monitoring incidents recorded.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {incidents.map((inc) => (
                <div key={inc.id} className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{inc.title}</span>
                    <div className="flex gap-1.5">
                      <Badge variant={inc.severity === 'critical' || inc.severity === 'high' ? 'danger' : 'warning'}>{inc.severity}</Badge>
                      <Badge variant={inc.status === 'resolved' ? 'success' : 'neutral'}>{inc.status}</Badge>
                    </div>
                  </div>
                  <p className="text-[#71717a]">{inc.description}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#71717a]">{inc.category} • {new Date(inc.created_at).toLocaleString('en-IN')}</span>
                    {inc.status !== 'resolved' && (
                      <div className="flex gap-1.5">
                        {inc.status === 'open' && (
                          <Button size="sm" variant="secondary" onClick={() => handleIncident(inc.id, 'acknowledged')}>Acknowledge</Button>
                        )}
                        <Button size="sm" onClick={() => handleIncident(inc.id, 'resolved')}>
                          <Check className="h-3 w-3" /> Resolve
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-3">
          <h3 className="text-sm font-bold">Approval History ({approvals.length})</h3>
          {approvals.length === 0 ? (
            <p className="text-xs text-[#71717a]">No approval decisions recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {approvals.map((ap) => (
                <div key={ap.id} className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge variant={ap.decision === 'approved' ? 'success' : 'danger'}>{ap.decision}</Badge>
                    <span className="text-[11px] text-[#71717a]">{new Date(ap.decided_at).toLocaleString('en-IN')}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#71717a] truncate">Execution: {ap.execution_id}</p>
                  {ap.notes && <p className="mt-1">{ap.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
