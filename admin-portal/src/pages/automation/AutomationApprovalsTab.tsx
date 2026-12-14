import { useState } from 'react';
import { Check, Play, ShieldAlert, X } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui/Primitives';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import type { AutomationExecution } from '@/services/automationService';

export function AutomationApprovalsTab({
  executions,
  onDecide,
  onExecute,
}: {
  executions: AutomationExecution[];
  onDecide: (id: string, decision: 'approved' | 'rejected' | 'cancelled', notes: string, elevated: boolean) => Promise<void>;
  onExecute: (id: string) => Promise<void>;
}) {
  const { admin } = useAdminAuth();
  const [notes, setNotes] = useState('');
  const [elevatedTarget, setElevatedTarget] = useState<AutomationExecution | null>(null);
  const [confirmText, setConfirmText] = useState('');

  const pending = executions.filter((e) => e.status === 'pending_approval');
  const readyToRun = executions.filter((e) => e.status === 'approved');

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold">Pending Approval Queue ({pending.length})</h3>
            <p className="text-xs text-[#71717a]">
              Self-approval is blocked by PostgreSQL when configured; restricted workflows require Super Admin confirmation.
            </p>
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Approval / rejection notes..."
            className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs w-full sm:w-64"
          />
        </div>

        {pending.length === 0 ? (
          <p className="text-xs text-[#71717a]">No workflow executions awaiting approval.</p>
        ) : (
          <div className="space-y-2.5">
            {pending.map((ex) => {
              const isSelf = ex.requested_by === admin?.id && ex.workflow?.prevent_self_approval;
              const isRestricted = Boolean(ex.workflow?.requires_elevated_auth);
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-[var(--border-subtle)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">{ex.workflow?.name ?? ex.workflow_id}</span>
                      <Badge variant={isRestricted ? 'danger' : 'warning'}>
                        {ex.workflow?.approval_policy.replace('_', ' ')}
                      </Badge>
                      {isSelf && <Badge variant="neutral">Self-Approval Blocked</Badge>}
                    </div>
                    <p className="text-xs text-[#71717a]">
                      Idempotency: <code>{ex.idempotency_key}</code> • Requested:{' '}
                      {new Date(ex.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={isSelf}
                      onClick={() => {
                        if (isRestricted) {
                          setElevatedTarget(ex);
                          setConfirmText('');
                        } else {
                          onDecide(ex.id, 'approved', notes, false);
                        }
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onDecide(ex.id, 'rejected', notes || 'Rejected by admin', false)}
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-bold">Approved & Ready to Execute ({readyToRun.length})</h3>
        {readyToRun.length === 0 ? (
          <p className="text-xs text-[#71717a]">No approved executions waiting in queue.</p>
        ) : (
          readyToRun.map((ex) => (
            <div key={ex.id} className="rounded-xl border border-[var(--border-subtle)] p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{ex.workflow?.name}</p>
                <p className="text-xs text-[#71717a]">Approved at {ex.approved_at ? new Date(ex.approved_at).toLocaleString('en-IN') : '—'}</p>
              </div>
              <Button size="sm" onClick={() => onExecute(ex.id)}>
                <Play className="h-3.5 w-3.5" /> Execute Now
              </Button>
            </div>
          ))
        )}
      </Card>

      <Modal
        open={Boolean(elevatedTarget)}
        onClose={() => setElevatedTarget(null)}
        title="Elevated Authorization Required"
      >
        {elevatedTarget && (
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                You are approving a <strong>restricted, high-risk workflow</strong> (
                {elevatedTarget.workflow?.name}). Type <code>CONFIRM</code> to authorize.
              </span>
            </div>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type CONFIRM"
              className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setElevatedTarget(null)}>Cancel</Button>
              <Button
                disabled={confirmText !== 'CONFIRM' || !admin?.isSuperAdmin}
                onClick={async () => {
                  await onDecide(elevatedTarget.id, 'approved', notes || 'Elevated Super Admin approval', true);
                  setElevatedTarget(null);
                }}
              >
                Authorize & Approve
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
