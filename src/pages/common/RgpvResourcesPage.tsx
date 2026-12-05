import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

interface RgpvResourceRow {
  id: string;
  title: string;
  category: 'syllabus' | 'notice' | 'exam_update' | 'circular';
  branch_code: string | null;
  semester_number: number | null;
  source_url: string;
  last_verified_at: string;
}

export function RgpvResourcesPage() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<RgpvResourceRow[]>([]);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    supabase
      .from('rgpv_resources')
      .select('id, title, category, branch_code, semester_number, source_url, last_verified_at')
      .order('last_verified_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        setRows((data as RgpvResourceRow[]) ?? []);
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
        <Skeleton className="h-52" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Verified RGPV Resources"
        subtitle="Curated syllabus links, examination updates, and official circulars with source verification dates"
      />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No verified RGPV resource links have been published yet. Administrators and faculty can
            add verified RGPV URLs with verification timestamps.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.id} interactive>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{r.category.replace('_', ' ')}</Badge>
                    {r.branch_code && <Badge variant="neutral">{r.branch_code}</Badge>}
                    {r.semester_number && (
                      <Badge variant="neutral">Sem {r.semester_number}</Badge>
                    )}
                  </div>
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" /> Verified {r.last_verified_at}
                  </Badge>
                </div>

                <h3 className="text-base font-semibold">{r.title}</h3>
                <p className="truncate text-xs text-[var(--text-muted)]">{r.source_url}</p>

                <div className="flex justify-end">
                  <a href={r.source_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" size="sm">
                      Open Official Source <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
