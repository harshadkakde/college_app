import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import type { AutomationWorkflow } from '@/services/automationService';

export function DomainWorkflowPanel({
  title,
  subtitle,
  workflows,
  onTrigger,
}: {
  title: string;
  subtitle: string;
  workflows: AutomationWorkflow[];
  onTrigger: (key: string, payload?: Record<string, unknown>) => Promise<void>;
}) {
  const [noteInput, setNoteInput] = useState('');
  const [corrRecordId, setCorrRecordId] = useState('');
  const [corrStatus, setCorrStatus] = useState<'present' | 'absent' | 'approved_leave'>('approved_leave');
  const [corrReason, setCorrReason] = useState('');

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeExpiry, setNoticeExpiry] = useState('');

  const moduleName = workflows[0]?.module;

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!corrRecordId.trim() || !corrReason.trim()) return;
    await onTrigger('attendance_authorized_correction', {
      record_id: corrRecordId.trim(),
      new_status: corrStatus,
      reason: corrReason.trim(),
    });
    setCorrRecordId('');
    setCorrReason('');
  };

  const submitScheduledNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    await onTrigger('content_schedule_notice', {
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      category: 'Academic',
      target_role: 'all',
      expires_at: noticeExpiry ? new Date(noticeExpiry).toISOString() : null,
    });
    setNoticeTitle('');
    setNoticeBody('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-xs text-[#71717a]">{subtitle}</p>
      </div>

      {workflows.length === 0 ? (
        <Card className="p-6 text-sm text-[#71717a]">
          No workflows configured for this domain yet.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {workflows.map((wf) => (
            <Card key={wf.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">{wf.name}</h3>
                  <p className="text-xs text-[#71717a] mt-1">{wf.description}</p>
                </div>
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs text-[#71717a]">
                <span>Schedule: {wf.schedule_cron || 'On-demand'}</span>
                <Button
                  size="sm"
                  disabled={!wf.is_enabled}
                  onClick={() => onTrigger(wf.key, noteInput ? { note: noteInput } : {})}
                >
                  <Play className="h-3.5 w-3.5" /> Request Execution
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {moduleName === 'attendance' && (
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">
            Request Authorized Attendance Correction (Preserves Original Record)
          </h3>
          <form onSubmit={submitCorrection} className="grid gap-2.5 sm:grid-cols-4">
            <input
              value={corrRecordId}
              onChange={(e) => setCorrRecordId(e.target.value)}
              placeholder="Attendance Record UUID"
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
              required
            />
            <select
              value={corrStatus}
              onChange={(e) => setCorrStatus(e.target.value as typeof corrStatus)}
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="approved_leave">Approved Leave</option>
            </select>
            <input
              value={corrReason}
              onChange={(e) => setCorrReason(e.target.value)}
              placeholder="Audit reason..."
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
              required
            />
            <Button type="submit" size="sm">Submit Correction Request</Button>
          </form>
        </Card>
      )}

      {moduleName === 'content' && (
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Schedule Approval-Gated Notice</h3>
          <form onSubmit={submitScheduledNotice} className="grid gap-2.5 sm:grid-cols-4">
            <input
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Notice headline"
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
              required
            />
            <input
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="Notice summary/body"
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
              required
            />
            <input
              type="date"
              value={noticeExpiry}
              onChange={(e) => setNoticeExpiry(e.target.value)}
              className="h-9 rounded-xl border border-[#d4d4d8] px-3 text-xs"
            />
            <Button type="submit" size="sm">Request Notice Schedule</Button>
          </form>
        </Card>
      )}

      <Card className="p-4 flex flex-col sm:flex-row gap-2 sm:items-center">
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Optional execution context note (attached to payload)..."
          className="h-9 flex-1 rounded-xl border border-[#d4d4d8] px-3 text-xs"
        />
      </Card>
    </div>
  );
}
