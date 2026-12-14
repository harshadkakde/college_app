import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, Play, RefreshCw, Rocket, Shield, X } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui/Primitives';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import {
  automationService,
  type ApprovalPolicy,
  type AutomationExecution,
  type AutomationLogRow,
  type AutomationWorkflow,
  type DeploymentReleaseRow,
} from '@/services/automationService';
import { canApproveRelease, validateReleaseRequestInput } from '@/utils/deploymentValidation';

export function AutomationNotificationTab({
  onTrigger,
}: {
  onTrigger: (key: string, payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('all');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onTrigger('notification_campus_broadcast', {
      title: title.trim(),
      message: message.trim(),
      target_role: target,
    });
    setTitle('');
    setMessage('');
  };

  return (
    <Card className="p-5 space-y-4 max-w-xl">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-[#c94c4c]" />
        <h3 className="text-sm font-bold">Queue Audited Notification Broadcast</h3>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <select value={target} onChange={(e) => setTarget(e.target.value)} className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm">
          <option value="all">All Students & Faculty</option>
          <option value="student">Students Only</option>
          <option value="faculty">Faculty Only</option>
        </select>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Broadcast Title" className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message body..." className="w-full rounded-xl border border-[#d4d4d8] p-3 text-sm" required />
        <Button type="submit" size="sm">Request Notification Workflow</Button>
      </form>
    </Card>
  );
}

export function AutomationDeploymentTab({
  onTrigger,
}: {
  onTrigger: (key: string) => Promise<void>;
}) {
  const { admin } = useAdminAuth();
  const [releases, setReleases] = useState<DeploymentReleaseRow[]>([]);
  const [commitSha, setCommitSha] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const [targetApp, setTargetApp] = useState<'both' | 'campus-app' | 'admin-portal'>('both');
  const [changedFiles, setChangedFiles] = useState('');
  const [migrations, setMigrations] = useState('');
  const [ciStatus, setCiStatus] = useState<'pending' | 'passed' | 'failed'>('pending');
  const [testSummary, setTestSummary] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [msg, setMsg] = useState('');

  const loadReleases = async () => {
    const data = await automationService.listDeploymentReleases();
    setReleases(data);
  };

  useEffect(() => {
    loadReleases();
  }, []);

  const submitRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateReleaseRequestInput({
      commitSha,
      commitMessage: commitMsg,
      targetApp,
      ciStatus,
      testSummary,
      releaseNotes,
    });
    if (!validation.ok) {
      setMsg(validation.message || 'Invalid release request.');
      return;
    }
    const res = await automationService.requestDeploymentRelease({
      commitSha,
      commitMessage: commitMsg,
      targetApp,
      changedFiles: changedFiles.split(',').map((s) => s.trim()).filter(Boolean),
      migrationFiles: migrations.split(',').map((s) => s.trim()).filter(Boolean),
      ciStatus,
      testSummary,
      releaseNotes,
    });
    setMsg(res.message || '');
    if (res.ok) {
      setCommitSha('');
      setCommitMsg('');
      setCiStatus('pending');
      setTestSummary('');
      setReleaseNotes('');
      await loadReleases();
    }
  };

  const latest = releases[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-3.5 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] uppercase font-semibold text-[#71717a]">Latest Commit</p>
          <p className="mt-1 text-sm font-mono font-bold truncate">{latest?.commit_sha || 'None'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase font-semibold text-[#71717a]">Build / CI Status</p>
          <p className="mt-1 text-sm font-bold capitalize">{latest?.ci_status || '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase font-semibold text-[#71717a]">Approval Status</p>
          <p className="mt-1 text-sm font-bold capitalize">{latest?.approval_status.replace('_', ' ') || '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase font-semibold text-[#71717a]">Deployment Status</p>
          <p className="mt-1 text-sm font-bold capitalize">{latest?.deployment_status || 'Manual Only'}</p>
        </Card>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Rocket className="h-4 w-4 text-[#c94c4c]" />
              <h3 className="text-sm font-bold">Request Manual Release</h3>
            </div>
            <Button size="sm" variant="secondary" onClick={() => onTrigger('deployment_config_verify')}>
              <Play className="h-3.5 w-3.5" /> Pre-Check
            </Button>
          </div>
          <form onSubmit={submitRelease} className="space-y-2.5 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input value={commitSha} onChange={(e) => setCommitSha(e.target.value)} placeholder="Commit SHA (e.g. f9bb5c6)" className="h-9 rounded-xl border border-[#d4d4d8] px-3" required />
              <select value={targetApp} onChange={(e) => setTargetApp(e.target.value as typeof targetApp)} className="h-9 rounded-xl border border-[#d4d4d8] px-2">
                <option value="both">Both Apps</option>
                <option value="campus-app">Campus App Only</option>
                <option value="admin-portal">Admin Portal Only</option>
              </select>
            </div>
            <input value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} placeholder="Commit message" className="h-9 w-full rounded-xl border border-[#d4d4d8] px-3" required />
            <input value={changedFiles} onChange={(e) => setChangedFiles(e.target.value)} placeholder="Changed files (comma-separated)" className="h-9 w-full rounded-xl border border-[#d4d4d8] px-3" />
            <input value={migrations} onChange={(e) => setMigrations(e.target.value)} placeholder="Migration files (never auto-executed)" className="h-9 w-full rounded-xl border border-[#d4d4d8] px-3" />
            <div className="grid grid-cols-2 gap-2">
              <select value={ciStatus} onChange={(e) => setCiStatus(e.target.value as typeof ciStatus)} className="h-9 rounded-xl border border-[#d4d4d8] px-2">
                <option value="pending">CI: Pending</option>
                <option value="passed">CI: Passed (Verified)</option>
                <option value="failed">CI: Failed</option>
              </select>
              <input value={testSummary} onChange={(e) => setTestSummary(e.target.value)} placeholder="Verified CI/test summary" className="h-9 rounded-xl border border-[#d4d4d8] px-3" />
            </div>
            <textarea rows={2} value={releaseNotes} onChange={(e) => setReleaseNotes(e.target.value)} placeholder="Release notes (min 10 chars)..." className="w-full rounded-xl border border-[#d4d4d8] p-2.5" required />
            <Button type="submit" size="sm" className="w-full">Submit Release for Approval</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold">Release History & Health Checks ({releases.length})</h3>
          {releases.length === 0 ? (
            <p className="text-xs text-[#71717a]">No manual releases requested yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {releases.map((rel) => (
                <div key={rel.id} className="rounded-xl border border-[var(--border-subtle)] p-3.5 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#c94c4c]">{rel.commit_sha} • {rel.target_app}</span>
                    <div className="flex gap-1.5">
                      <Badge variant={rel.approval_status === 'approved' ? 'success' : rel.approval_status === 'rejected' ? 'danger' : 'warning'}>
                        {rel.approval_status.replace('_', ' ')}
                      </Badge>
                      <Badge variant="neutral">{rel.deployment_status}</Badge>
                    </div>
                  </div>
                  <p className="font-semibold">{rel.commit_message}</p>
                  <p className="text-[#71717a]">{rel.release_notes}</p>
                  {rel.approval_status === 'pending_approval' && admin?.isSuperAdmin && rel.requested_by !== admin.id && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {canApproveRelease({
                        isSuperAdmin: Boolean(admin?.isSuperAdmin),
                        approvalStatus: rel.approval_status,
                        ciStatus: rel.ci_status,
                        requestedBy: rel.requested_by,
                        currentUserId: admin?.id,
                      }).allowed ? (
                        <Button size="sm" onClick={async () => { await automationService.decideDeploymentRelease(rel.id, 'approved'); await loadReleases(); }}>
                          <Check className="h-3 w-3" /> Approve Release
                        </Button>
                      ) : (
                        <span className="text-[11px] text-amber-700">CI must pass before approval</span>
                      )}
                      <Button size="sm" variant="danger" onClick={async () => { await automationService.decideDeploymentRelease(rel.id, 'rejected'); await loadReleases(); }}>
                        <X className="h-3 w-3" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function AutomationSecurityTab({
  onTrigger,
}: {
  onTrigger: (key: string) => Promise<void>;
}) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#c94c4c]" />
          <h3 className="text-sm font-bold">Security Anomaly & Audit Scan</h3>
        </div>
        <Button size="sm" onClick={() => onTrigger('security_session_audit')}>
          <Play className="h-3.5 w-3.5" /> Run Security Scan
        </Button>
      </div>
      <p className="text-xs text-[#71717a]">
        Scans <code>admin_activity_logs</code> for rejected invitations, unauthorized route attempts, and failed logins over the last 24 hours.
      </p>
    </Card>
  );
}

export function AutomationHistoryTab({
  executions,
  onRetry,
}: {
  executions: AutomationExecution[];
  onRetry: (id: string) => Promise<void>;
}) {
  const [selectedExec, setSelectedExec] = useState<AutomationExecution | null>(null);
  const [logs, setLogs] = useState<AutomationLogRow[]>([]);

  const openLogs = async (ex: AutomationExecution) => {
    setSelectedExec(ex);
    const data = await automationService.getExecutionLogs(ex.id);
    setLogs(data);
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-default)] bg-[#f7f7f8] uppercase text-[#71717a]">
            <tr>
              <th className="px-4 py-3">Workflow</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Attempts</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {executions.map((ex) => (
              <tr key={ex.id}>
                <td className="px-4 py-3 font-semibold">{ex.workflow?.name ?? ex.workflow_id}</td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      ex.status === 'completed'
                        ? 'success'
                        : ex.status === 'failed' || ex.status === 'rejected'
                        ? 'danger'
                        : ex.status === 'pending_approval'
                        ? 'warning'
                        : 'neutral'
                    }
                  >
                    {ex.status}
                  </Badge>
                </td>
                <td className="px-4 py-3">{ex.attempt_count}/{ex.max_attempts}</td>
                <td className="px-4 py-3 text-[#71717a]">{new Date(ex.created_at).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button size="sm" variant="ghost" onClick={() => openLogs(ex)}>
                    <Eye className="h-3.5 w-3.5" /> Logs
                  </Button>
                  {ex.status === 'failed' && ex.attempt_count < ex.max_attempts && (
                    <Button size="sm" variant="secondary" onClick={() => onRetry(ex.id)}>
                      <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {executions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[#71717a]">No workflow execution history yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <Modal open={Boolean(selectedExec)} onClose={() => setSelectedExec(null)} title={selectedExec?.workflow?.name || 'Execution Logs'}>
        <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
          {logs.length === 0 ? (
            <p className="text-[#71717a]">No log lines recorded.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="rounded-lg border border-[var(--border-subtle)] p-2.5">
                <div className="flex justify-between">
                  <Badge variant={l.level === 'error' ? 'danger' : 'neutral'}>{l.level}</Badge>
                  <span className="text-[#71717a]">{new Date(l.created_at).toLocaleTimeString('en-IN')}</span>
                </div>
                <p className="mt-1 font-medium">{l.message}</p>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

export function AutomationSettingsTab({
  workflows,
  onReload,
}: {
  workflows: AutomationWorkflow[];
  onReload: () => Promise<void>;
}) {
  const [msg, setMsg] = useState('');

  const update = async (
    id: string,
    updates: Partial<Pick<AutomationWorkflow, 'approval_policy' | 'prevent_self_approval' | 'is_enabled'>>
  ) => {
    const res = await automationService.updateWorkflowSettings(id, updates);
    setMsg(res.message || '');
    await onReload();
  };

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2 text-xs">{msg}</div>}
      <div className="space-y-3">
        {workflows.map((wf) => (
          <Card key={wf.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold">{wf.name}</p>
              <p className="text-xs text-[#71717a]">Module: {wf.module} • Retries: {wf.max_retries}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={wf.approval_policy}
                onChange={(e) => update(wf.id, { approval_policy: e.target.value as ApprovalPolicy })}
                className="h-9 rounded-xl border border-[#d4d4d8] px-2.5 bg-white"
              >
                <option value="automatic">Automatic</option>
                <option value="requires_approval">Requires Approval</option>
                <option value="restricted">Restricted</option>
              </select>
              <label className="flex items-center gap-1.5 border border-[var(--border-default)] rounded-xl px-2.5 h-9 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wf.prevent_self_approval}
                  onChange={(e) => update(wf.id, { prevent_self_approval: e.target.checked })}
                  className="accent-[#c94c4c]"
                />
                <span>No Self-Approval</span>
              </label>
              <Button
                size="sm"
                variant={wf.is_enabled ? 'secondary' : 'danger'}
                onClick={() => update(wf.id, { is_enabled: !wf.is_enabled })}
              >
                {wf.is_enabled ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
