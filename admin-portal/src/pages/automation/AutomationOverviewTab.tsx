import { Activity, CheckCircle2, Clock, Play, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import type { AutomationExecution, AutomationWorkflow } from '@/services/automationService';

export function AutomationOverviewTab({
  workflows,
  executions,
  onTrigger,
}: {
  workflows: AutomationWorkflow[];
  executions: AutomationExecution[];
  onTrigger: (key: string) => void;
}) {
  const pending = executions.filter((e) => e.status === 'pending_approval').length;
  const completed = executions.filter((e) => e.status === 'completed').length;
  const failed = executions.filter((e) => e.status === 'failed').length;

  const byModule = Array.from(
    workflows.reduce((map, wf) => {
      map.set(wf.module, (map.get(wf.module) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([module, count]) => ({ module, count }));

  return (
    <div className="space-y-6">
      <div className="grid gap-3.5 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-[#71717a]">Active Workflows</p>
              <p className="mt-1 text-2xl font-bold">{workflows.filter((w) => w.is_enabled).length}</p>
            </div>
            <Activity className="h-5 w-5 text-[#c94c4c]" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-[#71717a]">Pending Approval</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{pending}</p>
            </div>
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-[#71717a]">Completed Runs</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{completed}</p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-[#71717a]">Failed Runs</p>
              <p className="mt-1 text-2xl font-bold text-red-600">{failed}</p>
            </div>
            <XCircle className="h-5 w-5 text-red-600" />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-3">
          <h3 className="text-sm font-bold">Workflows by Domain</h3>
          <div className="h-56">
            {byModule.length === 0 ? (
              <p className="text-xs text-[#71717a]">No workflow definitions loaded.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byModule}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ececf0" />
                  <XAxis dataKey="module" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#c94c4c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold">Registered Operational Workflows ({workflows.length})</h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {workflows.map((wf) => (
              <div
                key={wf.id}
                className="rounded-xl border border-[var(--border-subtle)] p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold">{wf.name}</span>
                    <Badge
                      variant={
                        wf.approval_policy === 'automatic'
                          ? 'success'
                          : wf.approval_policy === 'restricted'
                          ? 'danger'
                          : 'warning'
                      }
                    >
                      {wf.approval_policy.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[#71717a] mt-0.5">{wf.description}</p>
                </div>
                <Button size="sm" variant="secondary" disabled={!wf.is_enabled} onClick={() => onTrigger(wf.key)}>
                  <Play className="h-3.5 w-3.5" /> Run
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
