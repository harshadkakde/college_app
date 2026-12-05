import { useEffect, useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { cn } from '@/utils/cn';

interface CalendarItem {
  id: string;
  title: string;
  description: string | null;
  type: 'exam' | 'assignment' | 'holiday' | 'event' | 'notice';
  date: string;
}

const FILTERS = ['all', 'exam', 'assignment', 'holiday', 'event', 'notice'] as const;

export function AcademicCalendarPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      const [{ data: calRows }, { data: asgRows }, { data: noticeRows }] = await Promise.all([
        supabase
          .from('academic_calendar_events')
          .select('id, title, description, event_type, event_date')
          .order('event_date', { ascending: true }),
        supabase
          .from('assignments')
          .select('id, title, due_date, subjects ( code )')
          .order('due_date', { ascending: true }),
        supabase
          .from('notices')
          .select('id, title, summary, category, published_at')
          .in('category', ['Holiday', 'Event', 'Exam'])
          .order('published_at', { ascending: false })
          .limit(15),
      ]);

      if (!active) return;

      const merged: CalendarItem[] = [
        ...(calRows ?? []).map((c) => ({
          id: `cal-${c.id}`,
          title: c.title,
          description: c.description,
          type: c.event_type as CalendarItem['type'],
          date: c.event_date,
        })),
        ...(asgRows ?? []).map((a) => {
          const subj = Array.isArray(a.subjects) ? a.subjects[0] : a.subjects;
          return {
            id: `asg-${a.id}`,
            title: `Assignment Due: ${a.title}`,
            description: subj?.code ? `Subject: ${subj.code}` : null,
            type: 'assignment' as const,
            date: a.due_date.slice(0, 10),
          };
        }),
        ...(noticeRows ?? []).map((n) => ({
          id: `not-${n.id}`,
          title: n.title,
          description: n.summary,
          type: (n.category === 'Holiday'
            ? 'holiday'
            : n.category === 'Exam'
            ? 'exam'
            : 'event') as CalendarItem['type'],
          date: n.published_at.slice(0, 10),
        })),
      ].sort((a, b) => a.date.localeCompare(b.date));

      setItems(merged);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const filtered = filter === 'all' ? items : items.filter((i) => i.type === filter);

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Academic Calendar"
        subtitle="Examination dates, assignment deadlines, holidays, and campus events"
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer',
              filter === f
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No academic calendar events scheduled yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.type === 'exam'
                          ? 'danger'
                          : item.type === 'holiday'
                          ? 'success'
                          : item.type === 'assignment'
                          ? 'warning'
                          : 'primary'
                      }
                    >
                      {item.type}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <CalendarIcon className="h-3.5 w-3.5" /> {item.date}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  {item.description && (
                    <p className="text-xs text-[var(--text-secondary)]">{item.description}</p>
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
