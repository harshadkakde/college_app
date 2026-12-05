import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Download,
  History,
  Printer,
  Users,
} from 'lucide-react';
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
  type AttendanceCorrectionRow,
  type AttendanceSessionRecord,
  type AttendanceSessionSummary,
  type FacultyAllocation,
  type FacultyProfileData,
} from '@/services/facultyService';
import { cn } from '@/utils/cn';

type MarkStatus = 'present' | 'absent' | 'approved_leave';

export function FacultyAttendancePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FacultyProfileData | null>(null);
  const [allocations, setAllocations] = useState<FacultyAllocation[]>([]);
  const [recentSessions, setRecentSessions] = useState<AttendanceSessionSummary[]>([]);

  // Steps 1-5: Selection state
  const [sessionId, setSessionId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [allocationId, setAllocationId] = useState('');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessionSlot, setSessionSlot] = useState('Lecture 1 (09:30 AM)');
  const [topic, setTopic] = useState('');

  // Steps 6-9: Student roster & marking
  const [roster, setRoster] = useState<
    Array<{ id: string; enrollmentNumber: string; fullName: string }>
  >([]);
  const [marks, setMarks] = useState<Record<string, MarkStatus>>({});
  const [fetchingRoster, setFetchingRoster] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Corrections & history modal
  const [inspectSession, setInspectSession] = useState<AttendanceSessionSummary | null>(null);
  const [sessionRecords, setSessionRecords] = useState<AttendanceSessionRecord[]>([]);
  const [corrections, setCorrections] = useState<AttendanceCorrectionRow[]>([]);
  const [correctionReason, setCorrectionReason] = useState('');

  const loadInitial = async () => {
    const [prof, allocs, sess] = await Promise.all([
      facultyService.getFacultyProfile(),
      facultyService.getAssignedAllocations(),
      facultyService.getRecentAttendanceSessions(),
    ]);
    setProfile(prof);
    setAllocations(allocs);
    setRecentSessions(sess);
    if (allocs.length > 0) {
      setSessionId(allocs[0].academicSessionId);
      setBranchId(allocs[0].branchId);
      setSemesterId(allocs[0].semesterId);
      setAllocationId(allocs[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const sessionsList = useMemo(() => {
    const map = new Map<string, string>();
    allocations.forEach((a) => map.set(a.academicSessionId, a.academicSessionLabel));
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [allocations]);

  const branchesList = useMemo(() => {
    const map = new Map<string, string>();
    allocations
      .filter((a) => !sessionId || a.academicSessionId === sessionId)
      .forEach((a) => map.set(a.branchId, `${a.branchCode} — ${a.branchName}`));
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [allocations, sessionId]);

  const semestersList = useMemo(() => {
    const map = new Map<string, string>();
    allocations
      .filter(
        (a) =>
          (!sessionId || a.academicSessionId === sessionId) &&
          (!branchId || a.branchId === branchId)
      )
      .forEach((a) => map.set(a.semesterId, a.semesterLabel));
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [allocations, sessionId, branchId]);

  const filteredAllocations = useMemo(
    () =>
      allocations.filter(
        (a) =>
          (!sessionId || a.academicSessionId === sessionId) &&
          (!branchId || a.branchId === branchId) &&
          (!semesterId || a.semesterId === semesterId)
      ),
    [allocations, sessionId, branchId, semesterId]
  );

  const activeAllocation =
    filteredAllocations.find((a) => a.id === allocationId) ?? filteredAllocations[0];

  // Step 6: Fetch enrolled students & check duplicates
  const handleFetchStudents = async () => {
    if (!activeAllocation) return;
    setFeedback('');
    setFetchingRoster(true);
    const [students, isDup] = await Promise.all([
      facultyService.fetchStudentsForSession(
        activeAllocation.subjectId,
        activeAllocation.academicSessionId,
        activeAllocation.section
      ),
      facultyService.checkDuplicateSession(
        activeAllocation.subjectId,
        activeAllocation.section,
        sessionDate
      ),
    ]);
    setDuplicateWarning(isDup);
    setRoster(students);
    setMarks(Object.fromEntries(students.map((s) => [s.id, 'present' as MarkStatus])));
    setFetchingRoster(false);
  };

  // Step 9: Save attendance
  const handleConfirmSave = async () => {
    if (!profile || !activeAllocation) return;
    setSaving(true);
    const res = await facultyService.saveAttendanceSession({
      facultyId: profile.id,
      subjectId: activeAllocation.subjectId,
      academicSessionId: activeAllocation.academicSessionId,
      section: activeAllocation.section,
      sessionDate,
      sessionSlot,
      topic,
      records: roster.map((s) => ({
        studentId: s.id,
        status: marks[s.id] ?? 'present',
      })),
    });
    setSaving(false);
    setConfirmOpen(false);
    setFeedback(res.message);
    if (res.ok) {
      setRoster([]);
      await loadInitial();
    }
  };

  const openSessionInspector = async (sess: AttendanceSessionSummary) => {
    setInspectSession(sess);
    setCorrectionReason('');
    const [recs, corrs] = await Promise.all([
      facultyService.getSessionRecords(sess.id),
      facultyService.getSessionCorrections(sess.id),
    ]);
    setSessionRecords(recs);
    setCorrections(corrs);
  };

  const handleCorrectRecord = async (
    rec: AttendanceSessionRecord,
    newStatus: 'present' | 'absent' | 'approved_leave'
  ) => {
    if (!inspectSession || !profile) return;
    const reason = correctionReason.trim() || 'Authorized faculty correction';
    const res = await facultyService.correctAttendanceRecord({
      sessionId: inspectSession.id,
      recordId: rec.recordId,
      studentId: rec.studentId,
      facultyId: profile.id,
      previousStatus: rec.status,
      newStatus,
      reason,
    });
    if (res.ok) {
      await openSessionInspector(inspectSession);
      await loadInitial();
    }
  };

  const exportCsvReport = () => {
    const header = 'Subject,Section,Date,Slot,Present,Absent,Approved Leave,Topic\n';
    const rows = recentSessions
      .map(
        (s) =>
          `${s.subjectCode},${s.section},${s.sessionDate},"${s.sessionSlot}",${s.presentCount},${s.absentCount},${s.leaveCount},"${s.topic || ''}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bist-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-60" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const counts = {
    present: roster.filter((s) => marks[s.id] === 'present').length,
    absent: roster.filter((s) => marks[s.id] === 'absent').length,
    approved_leave: roster.filter((s) => marks[s.id] === 'approved_leave').length,
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="9-step attendance workflow, duplicate protection, correction history, and exports"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportCsvReport}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / PDF
            </Button>
          </div>
        }
      />

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Steps 1-5: Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Steps 1–5: Select Session, Class & Date</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {allocations.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No subject allocations found for your Faculty ID.
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[var(--text-muted)]">
                    1. Academic Session
                  </label>
                  <select
                    value={sessionId}
                    onChange={(e) => setSessionId(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    {sessionsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[var(--text-muted)]">2. Branch</label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    {branchesList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[var(--text-muted)]">
                    3. Semester
                  </label>
                  <select
                    value={semesterId}
                    onChange={(e) => setSemesterId(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    {semestersList.map((sem) => (
                      <option key={sem.id} value={sem.id}>
                        {sem.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[var(--text-muted)]">
                    4. Assigned Subject & Sec
                  </label>
                  <select
                    value={activeAllocation?.id || ''}
                    onChange={(e) => setAllocationId(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    {filteredAllocations.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.subjectCode} ({a.section})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="5a. Session Date"
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                />
                <Input
                  label="5b. Class Slot"
                  value={sessionSlot}
                  onChange={(e) => setSessionSlot(e.target.value)}
                  placeholder="Lecture 1 (09:30 AM)"
                />
                <Input
                  label="Topic Covered (Optional)"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Pumping Lemma & DFA"
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleFetchStudents} isLoading={fetchingRoster}>
                  <Users className="h-4 w-4" />
                  Step 6: Fetch Enrolled Students
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {duplicateWarning && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[var(--status-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--status-danger)]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Duplicate session detected for {activeAllocation?.subjectCode} ({activeAllocation?.section})
            on {sessionDate}. Use the Recent Sessions list below to make authorized corrections instead.
          </span>
        </div>
      )}

      {/* Steps 7-9: Mark & Review */}
      {roster.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>
                Step 7: Mark Attendance ({roster.length} Students)
              </CardTitle>
              <p className="text-xs text-[var(--text-muted)]">
                Present: {counts.present} • Absent: {counts.absent} • Approved Leave:{' '}
                {counts.approved_leave}
              </p>
            </div>
            <Button
              disabled={duplicateWarning}
              onClick={() => setConfirmOpen(true)}
            >
              <CalendarCheck className="h-4 w-4" />
              Step 8: Review & Publish
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {roster.map((st) => {
              const status = marks[st.id] ?? 'present';
              return (
                <div
                  key={st.id}
                  className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold">{st.fullName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{st.enrollmentNumber}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['present', 'Present'],
                        ['absent', 'Absent'],
                        ['approved_leave', 'Approved Leave'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setMarks((prev) => ({ ...prev, [st.id]: val }))}
                        className={cn(
                          'rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors',
                          status === val
                            ? val === 'present'
                              ? 'border-[var(--status-success)] bg-[var(--status-success-soft)] text-[var(--status-success)]'
                              : val === 'absent'
                              ? 'border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                              : 'border-[var(--status-info)] bg-[var(--status-info-soft)] text-[var(--status-info)]'
                            : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Recent Sessions & Corrections */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--color-primary)]" />
            <CardTitle>Recent Sessions & Authorized Corrections</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {recentSessions.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No attendance sessions recorded yet.</p>
          ) : (
            recentSessions.map((sess) => (
              <div
                key={sess.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{sess.subjectCode}</Badge>
                    <Badge variant="neutral">Sec {sess.section}</Badge>
                    <span className="text-xs text-[var(--text-muted)]">{sess.sessionDate}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {sess.sessionSlot} • Present: {sess.presentCount} • Absent: {sess.absentCount} •
                    Leave: {sess.leaveCount}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openSessionInspector(sess)}>
                  Review / Correct
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Step 8-9 Confirmation Modal */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Attendance Publication"
        description={`${activeAllocation?.subjectCode} (Sec ${activeAllocation?.section}) • ${sessionDate}`}
      >
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[var(--status-success-soft)] p-3">
              <p className="text-xs">Present</p>
              <p className="text-lg font-bold text-[var(--status-success)]">{counts.present}</p>
            </div>
            <div className="rounded-xl bg-[var(--status-danger-soft)] p-3">
              <p className="text-xs">Absent</p>
              <p className="text-lg font-bold text-[var(--status-danger)]">{counts.absent}</p>
            </div>
            <div className="rounded-xl bg-[var(--status-info-soft)] p-3">
              <p className="text-xs">Leave</p>
              <p className="text-lg font-bold text-[var(--status-info)]">
                {counts.approved_leave}
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Publishing writes records to PostgreSQL and logs an audit entry. Student dashboards
            update immediately.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmSave} isLoading={saving}>
              Save Attendance
            </Button>
          </div>
        </div>
      </Modal>

      {/* Corrections & History Modal */}
      <Modal
        open={Boolean(inspectSession)}
        onClose={() => setInspectSession(null)}
        title={
          inspectSession
            ? `${inspectSession.subjectCode} • ${inspectSession.sessionDate}`
            : 'Session Corrections'
        }
        description="Authorized attendance corrections are logged with full history"
      >
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <Input
            label="Correction Reason"
            placeholder="e.g. Approved medical leave / roll call correction"
            value={correctionReason}
            onChange={(e) => setCorrectionReason(e.target.value)}
          />

          <div className="space-y-2">
            {sessionRecords.map((rec) => (
              <div
                key={rec.recordId}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] p-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold">{rec.studentName}</p>
                  <p className="text-[var(--text-muted)]">
                    {rec.enrollmentNumber} • Current: <strong>{rec.status}</strong>
                  </p>
                </div>
                <div className="flex gap-1">
                  {(['present', 'absent', 'approved_leave'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={rec.status === st}
                      onClick={() => handleCorrectRecord(rec, st)}
                      className="rounded-lg border border-[var(--border-default)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--state-hover)] disabled:opacity-40 cursor-pointer"
                    >
                      {st === 'approved_leave' ? 'Leave' : st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {corrections.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Correction History
              </p>
              {corrections.map((c) => (
                <p key={c.id} className="text-xs text-[var(--text-secondary)]">
                  {c.previousStatus} → <strong>{c.newStatus}</strong> ({c.reason}) •{' '}
                  {new Date(c.correctedAt).toLocaleString('en-IN')}
                </p>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </PageTransition>
  );
}
