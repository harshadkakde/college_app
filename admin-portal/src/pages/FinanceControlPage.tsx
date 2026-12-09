import { useEffect, useState } from 'react';
import { Badge, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function FinanceControlPage() {
  const [fees, setFees] = useState<Array<{ id: string; enrollment: string; name: string; total: number; paid: number; status: string }>>([]);
  const [scholarships, setScholarships] = useState<Array<{ id: string; scheme_name: string; provider: string; amount_label: string; status: string }>>([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    Promise.all([
      supabase.from('fees').select('id, tuition_fee, exam_fee, lab_fee, paid_amount, status, students ( enrollment_number, full_name )'),
      supabase.from('scholarships').select('id, scheme_name, provider, amount_label, status').order('created_at', { ascending: false }),
    ]).then(([fRes, sRes]) => {
      setFees(
        (fRes.data ?? []).map((f) => {
          const st = Array.isArray(f.students) ? f.students[0] : f.students;
          return {
            id: f.id,
            enrollment: st?.enrollment_number ?? '',
            name: st?.full_name ?? '',
            total: Number(f.tuition_fee) + Number(f.exam_fee) + Number(f.lab_fee),
            paid: Number(f.paid_amount),
            status: f.status,
          };
        })
      );
      setScholarships(sRes.data ?? []);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Fees & Scholarship Management</h1>
        <p className="text-sm text-[#71717a]">Verified institutional fee ledger and scholarship tracking</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Verified Student Fee Records ({fees.length})</h3>
          {fees.length === 0 ? (
            <p className="text-xs text-[#71717a]">No verified fee records imported yet.</p>
          ) : (
            fees.map((f) => (
              <div key={f.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <div>
                  <p className="font-semibold">{f.name} ({f.enrollment})</p>
                  <p className="text-[#71717a]">Total: ₹{f.total.toLocaleString('en-IN')} • Paid: ₹{f.paid.toLocaleString('en-IN')}</p>
                </div>
                <Badge variant={f.status === 'Paid' ? 'success' : f.status === 'Partial' ? 'warning' : 'danger'}>{f.status}</Badge>
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Scholarships ({scholarships.length})</h3>
          {scholarships.length === 0 ? (
            <p className="text-xs text-[#71717a]">No scholarship records published yet.</p>
          ) : (
            scholarships.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <div>
                  <p className="font-semibold">{s.scheme_name}</p>
                  <p className="text-[#71717a]">{s.provider} • {s.amount_label}</p>
                </div>
                <Badge variant="primary">{s.status}</Badge>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
