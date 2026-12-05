import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, ClipboardList, Upload } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import {
  studentService,
  type AssignmentWithSubmission,
  type StudentProfileData,
} from '@/services/studentService';

export function StudentAssignmentsPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadData = async () => {
    const [prof, asgs] = await Promise.all([
      studentService.getStudentProfile(),
      studentService.getAssignments(),
    ]);
    setProfile(prof);
    setAssignments(asgs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileUpload = async (
    assignmentId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setFeedbackMsg('Submitting assignment...');
    const res = await studentService.submitAssignment(
      assignmentId,
      profile.id,
      profile.userId,
      file
    );
    setFeedbackMsg(res.message);
    if (res.ok) {
      await loadData();
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-44" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Assignments"
        subtitle="Submit coursework securely and track faculty feedback"
      />

      {feedbackMsg && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedbackMsg}
        </div>
      )}

      {assignments.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No assignments have been published for your enrolled subjects yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {assignments.map((item) => {
            const sub = item.submission;
            return (
              <Card key={item.id}>
                <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{item.subjectCode}</Badge>
                      <Badge
                        variant={
                          sub?.status === 'Evaluated'
                            ? 'success'
                            : sub?.status === 'Submitted'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {sub ? sub.status : 'Pending'}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold">{item.title}</h3>
                    {item.description && (
                      <p className="text-xs text-[var(--text-secondary)]">{item.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <ClipboardList className="h-3.5 w-3.5" /> {item.subjectName} •{' '}
                        {item.facultyName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> Due:{' '}
                        {new Date(item.dueDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    {sub?.remarks && (
                      <p className="text-xs text-[var(--text-primary)] pt-1">
                        <strong>Faculty Feedback:</strong> {sub.remarks}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {sub?.status === 'Evaluated' ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--status-success)]">
                        <CheckCircle2 className="h-4 w-4" />
                        {sub.obtainedMarks ?? 0}/{item.maxMarks}
                      </span>
                    ) : (
                      <label className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-3.5 text-xs font-medium text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] cursor-pointer">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{sub ? 'Resubmit File' : 'Upload Submission'}</span>
                        <input
                          type="file"
                          accept=".pdf,.docx,.zip"
                          className="sr-only"
                          onChange={(e) => handleFileUpload(item.id, e)}
                        />
                      </label>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
