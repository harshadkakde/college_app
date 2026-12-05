import React, { useEffect, useState } from 'react';
import { ClipboardList, Download, Plus } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Progress';
import {
  facultyService,
  type AssignmentSubmissionRow,
  type FacultyAllocation,
  type FacultyAssignmentRow,
  type FacultyProfileData,
} from '@/services/facultyService';
import { storageService } from '@/services/storageService';

export function FacultyAssignmentsPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FacultyProfileData | null>(null);
  const [allocations, setAllocations] = useState<FacultyAllocation[]>([]);
  const [assignments, setAssignments] = useState<FacultyAssignmentRow[]>([]);

  const [allocationId, setAllocationId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxMarks, setMaxMarks] = useState('20');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [reviewing, setReviewing] = useState<FacultyAssignmentRow | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRow[]>([]);
  const [gradeMap, setGradeMap] = useState<Record<string, { marks: string; remarks: string }>>({});

  const load = async () => {
    const [prof, allocs, asgs] = await Promise.all([
      facultyService.getFacultyProfile(),
      facultyService.getAssignedAllocations(),
      facultyService.getFacultyAssignments(),
    ]);
    setProfile(prof);
    setAllocations(allocs);
    setAssignments(asgs);
    if (allocs.length > 0 && !allocationId) setAllocationId(allocs[0].id);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const alloc = allocations.find((a) => a.id === allocationId);
    if (!profile || !alloc || !title.trim() || !dueDate) return;

    setSubmitting(true);
    const res = await facultyService.createAssignment({
      facultyId: profile.id,
      subjectId: alloc.subjectId,
      section: alloc.section,
      title: title.trim(),
      description: description.trim(),
      dueDate: new Date(dueDate).toISOString(),
      maxMarks: Number(maxMarks) || 20,
      attachment,
    });
    setSubmitting(false);
    setFeedback(res.message);
    if (res.ok) {
      setTitle('');
      setDescription('');
      setAttachment(null);
      await load();
    }
  };

  const openReview = async (asg: FacultyAssignmentRow) => {
    setReviewing(asg);
    const subs = await facultyService.getAssignmentSubmissions(asg.id);
    setSubmissions(subs);
    setGradeMap(
      Object.fromEntries(
        subs.map((s) => [
          s.id,
          { marks: s.obtainedMarks !== null ? String(s.obtainedMarks) : '', remarks: s.remarks || '' },
        ])
      )
    );
  };

  const handleGrade = async (subId: string) => {
    const entry = gradeMap[subId];
    if (!entry) return;
    const res = await facultyService.gradeSubmission(
      subId,
      Number(entry.marks) || 0,
      entry.remarks
    );
    if (res.ok && reviewing) {
      await openReview(reviewing);
    }
  };

  const downloadSubmission = async (path: string) => {
    const res = await storageService.getSignedUrl('assignments', path, 300);
    if (res.ok && res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Assignments & Grading"
        subtitle="Create class assignments, review student submissions, and provide feedback"
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Create Assignment</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Class & Subject</label>
                <select
                  value={allocationId}
                  onChange={(e) => setAllocationId(e.target.value)}
                  className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  required
                >
                  {allocations.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.subjectCode} ({a.branchCode} Sem {a.semesterNumber} - {a.section})
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Assignment Title"
                placeholder="e.g. Construct Minimal DFA & Pumping Lemma"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium">Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Submission format and grading rubric..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Due Date"
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
                <Input
                  label="Max Marks"
                  type="number"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Attachment (Optional)</label>
                <input
                  type="file"
                  accept=".pdf,.docx,.zip"
                  onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                  className="text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-primary-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--color-primary)]"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={submitting}>
                <Plus className="h-4 w-4" />
                Publish Assignment
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Published Assignments ({assignments.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignments.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No assignments created yet.</p>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{a.subjectCode}</Badge>
                      <Badge variant="neutral">Sec {a.section}</Badge>
                      <Badge variant="info">{a.submissionCount} Submissions</Badge>
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold">{a.title}</h4>
                    <p className="text-xs text-[var(--text-muted)]">
                      Due: {new Date(a.dueDate).toLocaleString('en-IN')} • Max: {a.maxMarks} marks
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openReview(a)}>
                    <ClipboardList className="h-4 w-4" />
                    Review
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing?.title || 'Review Submissions'}
        description={`Max Marks: ${reviewing?.maxMarks ?? 20}`}
      >
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {submissions.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No student submissions yet.</p>
          ) : (
            submissions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[var(--border-subtle)] p-3 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{s.studentName}</p>
                    <p className="text-[var(--text-muted)]">{s.enrollmentNumber}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.status === 'Evaluated' ? 'success' : 'info'}>
                      {s.status}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadSubmission(s.storagePath)}
                    >
                      <Download className="h-3.5 w-3.5" /> File
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    placeholder="Marks"
                    value={gradeMap[s.id]?.marks ?? ''}
                    onChange={(e) =>
                      setGradeMap((prev) => ({
                        ...prev,
                        [s.id]: { ...prev[s.id], marks: e.target.value },
                      }))
                    }
                    className="h-9 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-2.5"
                  />
                  <input
                    type="text"
                    placeholder="Feedback remarks"
                    value={gradeMap[s.id]?.remarks ?? ''}
                    onChange={(e) =>
                      setGradeMap((prev) => ({
                        ...prev,
                        [s.id]: { ...prev[s.id], remarks: e.target.value },
                      }))
                    }
                    className="col-span-2 h-9 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-2.5"
                  />
                </div>
                <div className="flex justify-end">
                  <Button size="sm" onClick={() => handleGrade(s.id)}>
                    Save Grade
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </PageTransition>
  );
}
