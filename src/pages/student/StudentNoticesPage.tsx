import { useEffect, useState } from 'react';
import { Bell, Download, Pin } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { storageService } from '@/services/storageService';
import { studentService, type NoticeData } from '@/services/studentService';
import { cn } from '@/utils/cn';

const CATEGORIES = ['All', 'General', 'Exam', 'Academic', 'Scholarship', 'Holiday', 'Event'] as const;

export function StudentNoticesPage() {
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState<NoticeData[]>([]);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  useEffect(() => {
    let active = true;
    studentService.getNotices().then((data) => {
      if (!active) return;
      setNotices(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadAttachment = async (path: string) => {
    const res = await storageService.getSignedUrl('notices', path, 300);
    if (res.ok && res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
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

  const filtered =
    category === 'All' ? notices : notices.filter((n) => n.category === category);

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Campus Notices"
        subtitle="College notices, examination circulars, department updates, scholarships, and holidays"
      />

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer',
              category === cat
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--state-hover)]'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No notices found in this category.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((notice) => (
            <Card key={notice.id}>
              <CardContent className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={notice.isPinned ? 'primary' : 'neutral'}>
                      {notice.category}
                    </Badge>
                    {notice.departmentName && (
                      <Badge variant="neutral">{notice.departmentName}</Badge>
                    )}
                    {notice.isPinned && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)]">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {new Date(notice.publishedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <h3 className="text-base font-semibold">{notice.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {notice.body || notice.summary}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Bell className="h-3.5 w-3.5" />
                    Official BIST Circular
                  </span>
                  {notice.attachmentPath && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDownloadAttachment(notice.attachmentPath!)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Attachment
                    </Button>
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
