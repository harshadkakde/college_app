import React, { useEffect, useState } from 'react';
import { Archive, Plus } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function AcademicStructurePage() {
  const [departments, setDepartments] = useState<Array<{ id: string; code: string; name: string; hod_name: string | null }>>([]);
  const [branches, setBranches] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [semesters, setSemesters] = useState<Array<{ id: string; number: number; label: string }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; code: string; name: string; credits: number; is_archived: boolean }>>([]);

  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjBranchId, setSubjBranchId] = useState('');
  const [subjSemId, setSubjSemId] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [{ data: d }, { data: b }, { data: sem }, { data: sub }] = await Promise.all([
      supabase.from('departments').select('id, code, name, hod_name').order('code'),
      supabase.from('branches').select('id, code, name').order('code'),
      supabase.from('semesters').select('id, number, label').order('number'),
      supabase.from('subjects').select('id, code, name, credits, is_archived').order('code'),
    ]);
    setDepartments(d ?? []);
    setBranches(b ?? []);
    setSemesters(sem ?? []);
    setSubjects(sub ?? []);
    if (b?.length && !subjBranchId) setSubjBranchId(b[0].id);
    if (sem?.length && !subjSemId) setSubjSemId(sem[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const addDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.from('departments').insert({
      code: deptCode.toUpperCase().trim(),
      name: deptName.trim(),
    });
    setMsg(error ? error.message : 'Department added.');
    if (!error) {
      setDeptCode('');
      setDeptName('');
      await load();
    }
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !subjBranchId || !subjSemId) return;
    const { error } = await supabase.from('subjects').insert({
      code: subjCode.toUpperCase().trim(),
      name: subjName.trim(),
      branch_id: subjBranchId,
      semester_id: subjSemId,
      credits: 4,
    });
    setMsg(error ? error.message : 'Subject created.');
    if (!error) {
      setSubjCode('');
      setSubjName('');
      await load();
    }
  };

  const toggleArchiveSubject = async (id: string, current: boolean) => {
    if (!supabase) return;
    await supabase.from('subjects').update({ is_archived: !current }).eq('id', id);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Academic Structure Management</h1>
        <p className="text-sm text-[#71717a]">Manage departments, branches, semesters, subjects, and archival</p>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold">Add Department</h3>
          <form onSubmit={addDepartment} className="flex flex-col sm:flex-row gap-2">
            <input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code (AI)" className="h-10 w-28 rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
            <input value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department Name" className="h-10 flex-1 rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
            <Button type="submit" size="md"><Plus className="h-4 w-4" /> Add</Button>
          </form>
          <div className="flex flex-wrap gap-2 pt-2">
            {departments.map((d) => <Badge key={d.id} variant="neutral">{d.code} • {d.name}</Badge>)}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold">Add Subject</h3>
          <form onSubmit={addSubject} className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <input value={subjCode} onChange={(e) => setSubjCode(e.target.value)} placeholder="CS-601" className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
              <input value={subjName} onChange={(e) => setSubjName(e.target.value)} placeholder="Subject Name" className="col-span-2 h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={subjBranchId} onChange={(e) => setSubjBranchId(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm">
                {branches.map((b) => <option key={b.id} value={b.id}>{b.code} • {b.name}</option>)}
              </select>
              <select value={subjSemId} onChange={(e) => setSubjSemId(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm">
                {semesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <Button type="submit" size="sm">Create Subject</Button>
          </form>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-bold">Subjects Catalog ({subjects.length})</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <div key={s.id} className="rounded-xl border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="primary">{s.code}</Badge>
                  {s.is_archived && <Badge variant="warning">Archived</Badge>}
                </div>
                <p className="mt-1 text-xs font-semibold">{s.name}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => toggleArchiveSubject(s.id, s.is_archived)} title="Archive / Restore">
                <Archive className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
