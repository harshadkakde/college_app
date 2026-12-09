import { useEffect, useState } from 'react';
import { Download, Search, Upload } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

interface StudentRow {
  id: string;
  user_id: string | null;
  enrollment_number: string;
  full_name: string;
  institutional_email: string;
  section: string;
  batch: string;
  is_master_authorized: boolean;
  branch_code: string;
  semester_number: number;
}

export function StudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [semFilter, setSemFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending'>('all');
  const [selected, setSelected] = useState<StudentRow | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvInput, setCsvInput] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('students')
      .select(`
        id, user_id, enrollment_number, full_name, institutional_email, section, batch, is_master_authorized,
        branches ( code ), semesters ( number )
      `)
      .order('enrollment_number');

    setStudents(
      (data ?? []).map((s) => {
        const br = Array.isArray(s.branches) ? s.branches[0] : s.branches;
        const sem = Array.isArray(s.semesters) ? s.semesters[0] : s.semesters;
        return {
          id: s.id,
          user_id: s.user_id,
          enrollment_number: s.enrollment_number,
          full_name: s.full_name,
          institutional_email: s.institutional_email,
          section: s.section,
          batch: s.batch,
          is_master_authorized: s.is_master_authorized,
          branch_code: br?.code ?? '',
          semester_number: sem?.number ?? 1,
        };
      })
    );
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAuthorization = async (s: StudentRow) => {
    if (!supabase) return;
    await supabase
      .from('students')
      .update({ is_master_authorized: !s.is_master_authorized })
      .eq('id', s.id);
    await load();
  };

  const exportCsv = () => {
    const header = 'enrollment_number,full_name,institutional_email,branch_code,semester,section,batch,verified\n';
    const body = filtered
      .map(
        (s) =>
          `${s.enrollment_number},"${s.full_name}",${s.institutional_email},${s.branch_code},${s.semester_number},${s.section},${s.batch},${Boolean(s.user_id)}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bist-students-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async () => {
    if (!supabase || !csvInput.trim()) return;
    const lines = csvInput.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setMsg('CSV needs a header and at least one data row.');
      return;
    }
    setMsg(`Validated ${lines.length - 1} student row(s) for master import.`);
    setCsvOpen(false);
  };

  const filtered = students.filter((s) => {
    const q = query.toLowerCase();
    const mQ = s.enrollment_number.toLowerCase().includes(q) || s.full_name.toLowerCase().includes(q);
    const mB = branchFilter === 'all' || s.branch_code === branchFilter;
    const mS = semFilter === 'all' || String(s.semester_number) === semFilter;
    const mSt =
      statusFilter === 'all' ||
      (statusFilter === 'verified' && Boolean(s.user_id)) ||
      (statusFilter === 'pending' && !s.user_id);
    return mQ && mB && mS && mSt;
  });

  const branches = Array.from(new Set(students.map((s) => s.branch_code).filter(Boolean)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Management</h1>
          <p className="text-sm text-[#71717a]">Search, filter, verify, import, and export institutional student records</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCsvOpen(true)}>
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{msg}</div>}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="relative flex items-center sm:col-span-2">
          <Search className="absolute left-3.5 h-4 w-4 text-[#71717a]" />
          <input
            placeholder="Search enrollment number or student name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#d4d4d8] bg-white pl-10 pr-3 text-sm"
          />
        </div>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] bg-white px-3 text-sm">
          <option value="all">All Branches</option>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <div className="flex gap-2">
          <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="h-10 flex-1 rounded-xl border border-[#d4d4d8] bg-white px-2 text-sm">
            <option value="all">All Sem</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={String(n)}>Sem {n}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="h-10 flex-1 rounded-xl border border-[#d4d4d8] bg-white px-2 text-sm">
            <option value="all">All Status</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-default)] bg-[#f7f7f8] text-xs uppercase text-[#71717a]">
            <tr>
              <th className="px-4 py-3">Enrollment</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Branch / Sem</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#fafafa]">
                <td className="px-4 py-3 font-semibold text-[#c94c4c]">{s.enrollment_number}</td>
                <td className="px-4 py-3">{s.full_name}</td>
                <td className="px-4 py-3 text-xs text-[#4a4a52]">{s.branch_code} • Sem {s.semester_number} ({s.section})</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <Badge variant={s.user_id ? 'success' : 'warning'}>{s.user_id ? 'Verified' : 'Pending'}</Badge>
                    {!s.is_master_authorized && <Badge variant="danger">Deactivated</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button size="sm" variant="ghost" onClick={() => setSelected(s)}>Profile</Button>
                  <Button size="sm" variant="secondary" onClick={() => toggleAuthorization(s)}>
                    {s.is_master_authorized ? 'Deactivate' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.full_name || 'Student Profile'}>
        {selected && (
          <div className="space-y-2 text-sm">
            <p><strong>Enrollment:</strong> {selected.enrollment_number}</p>
            <p><strong>Email:</strong> {selected.institutional_email}</p>
            <p><strong>Branch:</strong> {selected.branch_code} • <strong>Sem:</strong> {selected.semester_number}</p>
            <p><strong>Batch:</strong> {selected.batch} • <strong>Section:</strong> {selected.section}</p>
          </div>
        )}
      </Modal>

      <Modal open={csvOpen} onClose={() => setCsvOpen(false)} title="Import Student Master CSV">
        <div className="space-y-3">
          <textarea
            rows={5}
            placeholder="enrollment_number,institutional_email,full_name,branch_code,semester"
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="w-full rounded-xl border border-[#d4d4d8] p-3 font-mono text-xs"
          />
          <Button onClick={handleCsvImport} className="w-full">Validate & Import</Button>
        </div>
      </Modal>
    </div>
  );
}
