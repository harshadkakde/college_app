import { useEffect, useState } from 'react';
import { Award, Calendar, ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { studentService, type StudentScholarshipData } from '@/services/studentService';

export function StudentScholarshipsPage() {
  const [loading, setLoading] = useState(true);
  const [scholarships, setScholarships] = useState<StudentScholarshipData[]>([]);

  useEffect(() => {
    let active = true;
    studentService.getScholarships().then((data) => {
      if (!active) return;
      setScholarships(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Scholarships & Grants"
        subtitle="Verified scholarship announcements, eligibility, deadlines, and status tracking"
      />

      {scholarships.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No scholarship records or announcements are currently linked to your profile.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {scholarships.map((item) => (
            <Card key={item.id} interactive className="flex flex-col justify-between">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <Award className="h-5 w-5" />
                  </div>
                  <Badge
                    variant={
                      item.status === 'Approved'
                        ? 'success'
                        : item.status === 'Applied'
                        ? 'info'
                        : item.status === 'Eligible'
                        ? 'primary'
                        : 'neutral'
                    }
                  >
                    {item.status}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-base font-semibold leading-snug">{item.schemeName}</h3>
                  <p className="text-xs font-medium text-[var(--text-muted)]">{item.provider}</p>
                </div>

                <div className="rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-3">
                  <p className="text-xs text-[var(--text-muted)]">Benefit</p>
                  <p className="text-sm font-bold text-[var(--color-primary)]">{item.amountLabel}</p>
                </div>

                {item.eligibilityNotes && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">Eligibility: </span>
                    {item.eligibilityNotes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  {item.deadline && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Calendar className="h-3.5 w-3.5" />
                      {item.deadline}
                    </span>
                  )}
                  {item.applicationUrl && (
                    <a href={item.applicationUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="secondary" size="sm">
                        Apply <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
