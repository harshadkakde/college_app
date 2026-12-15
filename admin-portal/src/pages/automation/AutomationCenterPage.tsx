import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/components/ui/Primitives';
import {
  automationService,
  type AutomationExecution,
  type AutomationWorkflow,
} from '@/services/automationService';
import { AutomationOverviewTab } from '@/pages/automation/AutomationOverviewTab';
import { AutomationApprovalsTab } from '@/pages/automation/AutomationApprovalsTab';
import { AutomationDatabaseTab } from '@/pages/automation/AutomationDatabaseTab';
import { AutomationMonitoringTab } from '@/pages/automation/AutomationMonitoringTab';
import { DomainWorkflowPanel } from '@/pages/automation/AutomationDomainTabs';
import {
  AutomationDeploymentTab,
  AutomationHistoryTab,
  AutomationNotificationTab,
  AutomationSecurityTab,
  AutomationSettingsTab,
} from '@/pages/automation/AutomationOpsTabs';

const TABS = [
  { key: 'overview', label: '1. Overview' },
  { key: 'approvals', label: '2. Approval Center' },
  { key: 'database', label: '3. Database Manager' },
  { key: 'users', label: '4. User Automation' },
  { key: 'academic', label: '5. Academic Automation' },
  { key: 'attendance', label: '6. Attendance Automation' },
  { key: 'content', label: '7. Content Automation' },
  { key: 'notifications', label: '8. Notification Center' },
  { key: 'deployment', label: '9. Deployment Manager' },
  { key: 'security', label: '10. Security Center' },
  { key: 'history', label: '11. Workflow History' },
  { key: 'monitoring', label: '12. Monitoring & Reports' },
  { key: 'settings', label: '13. Automation Settings' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function AutomationCenterPage() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [workflows, setWorkflows] = useState<AutomationWorkflow[]>([]);
  const [executions, setExecutions] = useState<AutomationExecution[]>([]);
  const [feedback, setFeedback] = useState('');

  const loadAll = async () => {
    const [wfs, exs] = await Promise.all([
      automationService.listWorkflows(),
      automationService.listExecutions(),
    ]);
    setWorkflows(wfs);
    setExecutions(exs);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleTrigger = async (key: string, payload: Record<string, unknown> = {}) => {
    const res = await automationService.requestExecution(key, payload);
    setFeedback(res.message || '');
    await loadAll();
  };

  const handleDecide = async (
    id: string,
    decision: 'approved' | 'rejected' | 'cancelled',
    notes: string,
    elevated: boolean
  ) => {
    const res = await automationService.decideExecution(id, decision, notes, elevated);
    setFeedback(res.message || '');
    await loadAll();
  };

  const handleExecute = async (id: string) => {
    const res = await automationService.runApprovedExecution(id);
    setFeedback(res.message || '');
    await loadAll();
  };

  const handleRetry = async (id: string) => {
    const res = await automationService.retryExecution(id);
    setFeedback(res.message || '');
    await loadAll();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          BIST Automation & Operations Center
        </h1>
        <p className="text-sm text-[#71717a]">
          Policy-governed workflows, server-side approval engine, idempotent execution, and audit logs
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-white px-4 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* 12-Module Tab Strip */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              tab === t.key
                ? 'border-[#c94c4c] bg-[#c94c4c] text-white'
                : 'border-[var(--border-default)] bg-white text-[#4a4a52] hover:bg-[#f7f7f8]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <AutomationOverviewTab
          workflows={workflows}
          executions={executions}
          onTrigger={handleTrigger}
        />
      )}

      {tab === 'approvals' && (
        <AutomationApprovalsTab
          executions={executions}
          onDecide={handleDecide}
          onExecute={handleExecute}
        />
      )}

      {tab === 'database' && (
        <AutomationDatabaseTab
          onRunHealthWorkflow={() => handleTrigger('db_schema_health_check')}
        />
      )}

      {tab === 'users' && (
        <DomainWorkflowPanel
          title="User Automation"
          subtitle="Student master reconciliation and pending faculty digests"
          workflows={workflows.filter((w) => w.module === 'users')}
          onTrigger={handleTrigger}
        />
      )}

      {tab === 'academic' && (
        <DomainWorkflowPanel
          title="Academic Automation"
          subtitle="Session rollovers and semester structural transitions"
          workflows={workflows.filter((w) => w.module === 'academic')}
          onTrigger={handleTrigger}
        />
      )}

      {tab === 'attendance' && (
        <DomainWorkflowPanel
          title="Attendance Automation"
          subtitle="Low-attendance scans (< 75%) and automated alert queuing"
          workflows={workflows.filter((w) => w.module === 'attendance')}
          onTrigger={handleTrigger}
        />
      )}

      {tab === 'content' && (
        <DomainWorkflowPanel
          title="Content Automation"
          subtitle="Expired notice archival and material lifecycle jobs"
          workflows={workflows.filter((w) => w.module === 'content')}
          onTrigger={handleTrigger}
        />
      )}

      {tab === 'notifications' && (
        <AutomationNotificationTab onTrigger={handleTrigger} />
      )}

      {tab === 'deployment' && (
        <AutomationDeploymentTab onTrigger={(k) => handleTrigger(k)} />
      )}

      {tab === 'security' && (
        <AutomationSecurityTab onTrigger={(k) => handleTrigger(k)} />
      )}

      {tab === 'history' && (
        <AutomationHistoryTab executions={executions} onRetry={handleRetry} />
      )}

      {tab === 'monitoring' && <AutomationMonitoringTab />}

      {tab === 'settings' && (
        <AutomationSettingsTab workflows={workflows} onReload={loadAll} />
      )}
    </motion.div>
  );
}
