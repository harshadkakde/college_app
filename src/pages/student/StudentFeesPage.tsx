import { useEffect, useState } from 'react';
import { Download, Receipt } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { storageService } from '@/services/storageService';
import {
  studentService,
  type FeePaymentHistoryRow,
  type StudentFeeData,
} from '@/services/studentService';

export function StudentFeesPage() {
  const [loading, setLoading] = useState(true);
  const [fees, setFees] = useState<StudentFeeData[]>([]);
  const [payments, setPayments] = useState<FeePaymentHistoryRow[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    let active = true;
    studentService.getFeesAndPayments().then((res) => {
      if (!active) return;
      setFees(res.fees);
      setPayments(res.payments);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadReceipt = async (path: string | null) => {
    if (!path) return;
    const res = await storageService.getSignedUrl('receipts', path, 180);
    if (res.ok && res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } else {
      setStatusMsg(res.error || 'Unable to download verified receipt.');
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

  const totals = fees.reduce(
    (acc, f) => ({
      total: acc.total + f.totalFee,
      paid: acc.paid + f.paidAmount,
      pending: acc.pending + f.pendingAmount,
    }),
    { total: 0, paid: 0, pending: 0 }
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Fees & Verified Receipts"
        subtitle="Authorized institutional fee ledger and payment history"
      />

      {statusMsg && (
        <div className="rounded-xl bg-[var(--status-warning-soft)] px-4 py-2.5 text-xs font-medium text-[var(--status-warning)]">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Total Fees</p>
            <p className="mt-1 text-2xl font-bold">₹{totals.total.toLocaleString('en-IN')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Paid Fees</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-success)]">
              ₹{totals.paid.toLocaleString('en-IN')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Pending Fees</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-danger)]">
              ₹{totals.pending.toLocaleString('en-IN')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Semester Fee Records</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {fees.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No verified fee records imported for your account yet.
            </p>
          ) : (
            fees.map((fee) => (
              <div
                key={fee.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {fee.semesterLabel} ({fee.academicYear})
                    </span>
                    <Badge
                      variant={
                        fee.status === 'Paid'
                          ? 'success'
                          : fee.status === 'Partial'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {fee.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Total: ₹{fee.totalFee.toLocaleString('en-IN')} • Paid: ₹
                    {fee.paidAmount.toLocaleString('en-IN')} • Due: {fee.dueDate}
                  </p>
                </div>

                {fee.receiptPath && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadReceipt(fee.receiptPath)}
                  >
                    <Download className="h-4 w-4" />
                    Receipt
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[var(--color-primary)]" />
            <CardTitle>Verified Payment History</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {payments.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No verified payment transactions recorded.</p>
          ) : (
            payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-sm"
              >
                <div>
                  <p className="font-semibold">₹{p.amount.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {p.paymentMode} • Ref: {p.transactionRef} •{' '}
                    {new Date(p.paidAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                {p.receiptPath && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadReceipt(p.receiptPath)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
