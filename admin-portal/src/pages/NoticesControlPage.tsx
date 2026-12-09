import React, { useEffect, useState } from 'react';
import { Archive, Megaphone } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { useAdminAuth } from '@/hooks/useAdminAuth';

export function NoticesControlPage() {
  const { admin } = useAdminAuth();
  const [notices, setNotices] = useState<Array<{ id: string; title: string; category: string; target_role: string; is_archived: boolean; published_at: string }>>([]);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState('Academic');
  const [targetRole, setTargetRole] = useState('all');
  const [expiresAt, setExpiresAt] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('notices')
      .select('id, title, category, target_role, is_archived, published_at')
      .order('published_at', { ascending: false });
    setNotices(data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !admin) return;
    const { error } = await supabase.from('notices').insert({
      title: title.trim(),
      summary: summary.trim(),
      body: summary.trim(),
      category,
      target_role: targetRole,
      is_pinned: true,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      published_by: admin.id,
    });
    setMsg(error ? error.message : 'College-wide notice published.');
    if (!error) {
      setTitle('');
      setSummary('');
      await load();
    }
  };

  const archiveNotice = async (id: string, cur: boolean) => {
    if (!supabase) return;
    await supabase.from('notices').update({ is_archived: !cur }).eq('id', id);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notice & Announcement Control</h1>
        <p className="text-sm text-[#71717a]">Publish, schedule, target, and archive institutional notices</p>
      </div>

      {msg && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h3 className="text-sm font-bold">Publish New Notice</h3>
          <form onSubmit={publish} className="space-y-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notice Headline" className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
            <div className="grid grid-cols-2 gap-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm">
                <option value="Academic">Academic</option>
                <option value="Exam">Exam</option>
                <option value="Scholarship">Scholarship</option>
                <option value="Holiday">Holiday</option>
                <option value="Event">Event</option>
                <option value="General">General</option>
              </select>
              <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="h-10 rounded-xl border border-[#d4d4d8] px-3 text-sm">
                <option value="all">All Campus</option>
                <option value="student">Students Only</option>
                <option value="faculty">Faculty Only</option>
              </select>
            </div>
            <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Notice body..." className="w-full rounded-xl border border-[#d4d4d8] p-3 text-sm" required />
            <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm" />
            <Button type="submit" className="w-full"><Megaphone className="h-4 w-4" /> Publish Notice</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-bold">All Notices ({notices.length})</h3>
          {notices.map((n) => (
            <div key={n.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{n.category}</Badge>
                  <Badge variant="neutral">Target: {n.target_role}</Badge>
                  {n.is_archived && <Badge variant="warning">Archived</Badge>}
                </div>
                <p className="mt-1 text-sm font-semibold">{n.title}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => archiveNotice(n.id, n.is_archived)}>
                <Archive className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
