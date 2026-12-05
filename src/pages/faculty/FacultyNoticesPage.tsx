import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import { useAuth } from '@/hooks/useAuth';
import {
  facultyService,
  type FacultyNoticeRow,
} from '@/services/facultyService';

export function FacultyNoticesPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState<FacultyNoticeRow[]>([]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FacultyNoticeRow['category']>('Academic');
  const [targetRole, setTargetRole] = useState<'all' | 'student' | 'faculty'>('student');
  const [publishedAt, setPublishedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiresAt, setExpiresAt] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    const data = await facultyService.getFacultyNotices();
    setNotices(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !title.trim() || !body.trim()) return;
    setSubmitting(true);
    const res = await facultyService.publishNotice({
      userId: profile.id,
      title: title.trim(),
      body: body.trim(),
      category,
      targetRole,
      publishedAt: publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString(),
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : '',
      attachment,
    });
    setSubmitting(false);
    setFeedback(res.message);
    if (res.ok) {
      setTitle('');
      setBody('');
      setAttachment(null);
      await load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Notice Management"
        subtitle="Publish notices with categories, attachments, target audience, and expiry dates"
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Publish Notice</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FacultyNoticeRow['category'])}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Exam">Exam</option>
                    <option value="Event">Event</option>
                    <option value="Scholarship">Scholarship</option>
                    <option value="Holiday">Holiday</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium">Target Audience</label>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as typeof targetRole)}
                    className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  >
                    <option value="student">Students</option>
                    <option value="all">All Campus</option>
                    <option value="faculty">Faculty Only</option>
                  </select>
                </div>
              </div>

              <Input
                label="Title"
                placeholder="e.g. Lab Viva Schedule for CSE 5th Sem"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium">Description</label>
                <textarea
                  rows={4}
                  placeholder="Write detailed instructions..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Publish Date"
                  type="date"
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                />
                <Input
                  label="Expiry Date (Optional)"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Attachment (PDF/PNG/JPG)</label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                  className="text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-primary-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--color-primary)]"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={submitting}>
                <Megaphone className="h-4 w-4" />
                Publish Notice
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Published Notices ({notices.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notices.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notices published yet.</p>
            ) : (
              notices.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{n.category}</Badge>
                      <Badge variant="neutral">Target: {n.targetRole}</Badge>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {new Date(n.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold">{n.title}</h4>
                  <p className="text-xs text-[var(--text-secondary)]">{n.body || n.summary}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
