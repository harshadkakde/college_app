import React, { useEffect, useState } from 'react';
import { BookOpen, Check, X } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function FacultyPage() {
  const [faculty, setFaculty] = useState<Array<{ id: string; faculty_id: string; full_name: string; institutional_email: string; designation: string; approval_status: string }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [sessions, setSessions] = useState<Array<{ id: string; label: string }>>([]);
  const [allocFacultyId, setAllocFacultyId] = useState('');
  const [allocSubjectId, setAllocSubjectId] = useState('');
  const [allocSessionId, setAllocSessionId] = useState('');
  const [allocSection, setAllocSection] = useState('A');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [{ data: fac }, { data: sub }, { data: sess }] = await Promise.all([
      supabase.from('faculty').select('id, faculty_id, full_name, institutional_email, designation, approval_status').order('full_name'),
      supabase.from('subjects').select('id, code, name').order('code'),
      supabase.from('academic_sessions').select('id, label').order('start_date', { ascending: false }),
    ]);
    setFaculty(fac ?? []);
    setSubjects(sub ?? []);
    setSessions(sess ?? []);
    if (fac?.length && !allocFacultyId) setAllocFacultyId(fac[0].id);
    if (sub?.length && !allocSubjectId) setAllocSubjectId(sub[0].id);
    if (sess?.length && !allocSessionId) setAllocSessionId(sess[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id: string, decision: 'approved' | 'rejected') => {
    if (!supabase) return;
    await supabase.rpc('admin_review_faculty', { p_faculty_uuid: id, p_decision: decision });
    setMsg(`Faculty status updated to ${decision}.`);
    await load();
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !allocFacultyId || !allocSubjectId || !allocSessionId) return;
    const { error } = await supabase.from('faculty_subjects').insert({
      faculty_id: allocFacultyId,
      subject_id: allocSubjectId,
      academic_session_id: allocSessionId,
      section: allocSection,
    });
    setMsg(error ? error.message : 'Subject allocated to faculty successfully.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Faculty & Subject Allocation</h1>
        <p className="text-sm text-[#71717a]">Verify faculty accounts and assign subject teaching responsibilities</p>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs font-medium">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#c94c4c]" />
            <h3 className="text-sm font-bold">Allocate Subject to Faculty</h3>
          </div>
          <form onSubmit={handleAllocate} className="space-y-3">
            <select value={allocFacultyId} onChange={(e) => setAllocFacultyId(e.target.value)} className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm">
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.full_name} ({f.faculty_id})</option>)}
            </select>
            <select value={allocSubjectId} onChange={(e) => setAllocSubjectId(e.target.value)} className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} • {s.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={allocSessionId} onChange={(e) => setAllocSessionId(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm">
                {sessions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <input value={allocSection} onChange={(e) => setAllocSection(e.target.value)} placeholder="Section (A)" className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm" />
            </div>
            <Button type="submit" className="w-full">Allocate Subject</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold">Faculty Directory ({faculty.length})</h3>
          {faculty.map((f) => (
            <div key={f.id} className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{f.faculty_id}</Badge>
                  <Badge variant={f.approval_status === 'approved' ? 'success' : f.approval_status === 'pending' ? 'warning' : 'danger'}>
                    {f.approval_status}
                  </Badge>
                </div>
                <p className="mt-1 font-semibold text-sm">{f.full_name} • {f.designation}</p>
                <p className="text-xs text-[#71717a]">{f.institutional_email}</p>
              </div>
              <div className="flex gap-2">
                {f.approval_status !== 'approved' && (
                  <Button size="sm" onClick={() => review(f.id, 'approved')}>
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                )}
                {f.approval_status !== 'rejected' && (
                  <Button size="sm" variant="danger" onClick={() => review(f.id, 'rejected')}>
                    <X className="h-3.5 w-3.5" /> Deactivate
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
