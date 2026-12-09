import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Badge, Button, Card, cn } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

interface FacultyReq {
  id: string;
  faculty_id: string;
  full_name: string;
  institutional_email: string;
  designation: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

interface StudentReq {
  id: string;
  identifier: string;
  full_name: string;
  email: string;
  branch_code: string | null;
  semester_number: number | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
}

export function ApprovalsPage() {
  const [tab, setTab] = useState<'pending_faculty' | 'pending_students' | 'history'>('pending_faculty');
  const [facultyReqs, setFacultyReqs] = useState<FacultyReq[]>([]);
  const [studentReqs, setStudentReqs] = useState<StudentReq[]>([]);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [{ data: fac }, { data: stud }] = await Promise.all([
      supabase.from('faculty').select('*').order('created_at', { ascending: false }),
      supabase.from('registration_requests').select('*').order('created_at', { ascending: false }),
    ]);
    setFacultyReqs((fac as FacultyReq[]) ?? []);
    setStudentReqs((stud as StudentReq[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const reviewFaculty = async (id: string, decision: 'approved' | 'rejected') => {
    if (!supabase) return;
    const { error } = await supabase.rpc('admin_review_faculty', {
      p_faculty_uuid: id,
      p_decision: decision,
    });
    setMsg(error ? error.message : `Faculty ${decision}.`);
    await load();
  };

  const reviewStudentRequest = async (id: string, status: 'approved' | 'rejected') => {
    if (!supabase) return;
    const { error } = await supabase
      .from('registration_requests')
      .update({
        status,
        rejection_reason: status === 'rejected' ? reason || 'Verification failed' : null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);
    setMsg(error ? error.message : `Student request ${status}.`);
    setReason('');
    await load();
  };

  const pendingFaculty = facultyReqs.filter((f) => f.approval_status === 'pending');
  const pendingStudents = studentReqs.filter(
    (s) => s.status === 'pending' || s.status === 'verification_failed' || s.status === 'needs_info'
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Registration Approval Center</h1>
        <p className="text-sm text-[#71717a]">
          Verify institutional records and approve or reject student & faculty onboarding requests
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--border-default)] bg-white px-4 py-2.5 text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          ['pending_faculty', `Pending Faculty (${pendingFaculty.length})`],
          ['pending_students', `Pending Students (${pendingStudents.length})`],
          ['history', 'Approval History'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold border cursor-pointer',
              tab === key
                ? 'bg-[#c94c4c] text-white border-[#c94c4c]'
                : 'bg-white text-[#4a4a52] border-[var(--border-default)]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'pending_faculty' && (
        <Card className="p-5 space-y-3">
          {pendingFaculty.length === 0 ? (
            <p className="text-sm text-[#71717a]">No pending faculty registrations.</p>
          ) : (
            pendingFaculty.map((f) => (
              <div key={f.id} className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{f.faculty_id}</Badge>
                    <Badge variant="warning">Pending Approval</Badge>
                  </div>
                  <p className="mt-1 font-semibold">{f.full_name} • {f.designation}</p>
                  <p className="text-xs text-[#71717a]">{f.institutional_email}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => reviewFaculty(f.id, 'approved')}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => reviewFaculty(f.id, 'rejected')}>
                    <X className="h-4 w-4" /> Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'pending_students' && (
        <Card className="p-5 space-y-4">
          <input
            type="text"
            placeholder="Optional rejection / verification note..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-10 w-full max-w-md rounded-xl border border-[#d4d4d8] px-3 text-sm"
          />
          {pendingStudents.length === 0 ? (
            <p className="text-sm text-[#71717a]">No pending student registration requests.</p>
          ) : (
            pendingStudents.map((s) => (
              <div key={s.id} className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{s.identifier}</Badge>
                    <Badge variant={s.status === 'verification_failed' ? 'danger' : 'warning'}>{s.status}</Badge>
                  </div>
                  <p className="mt-1 font-semibold">{s.full_name}</p>
                  <p className="text-xs text-[#71717a]">{s.email} • {s.branch_code} Sem {s.semester_number}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => reviewStudentRequest(s.id, 'approved')}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => reviewStudentRequest(s.id, 'rejected')}>
                    <X className="h-4 w-4" /> Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card className="p-5 space-y-2.5">
          {facultyReqs.filter((f) => f.approval_status !== 'pending').map((f) => (
            <div key={f.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
              <span><strong>{f.full_name}</strong> ({f.faculty_id})</span>
              <Badge variant={f.approval_status === 'approved' ? 'success' : 'danger'}>{f.approval_status}</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
