import React, { useEffect, useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function NotificationsControlPage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState<'all' | 'student' | 'faculty'>('all');
  const [history, setHistory] = useState<Array<{ id: string; title: string; message: string; type: string; created_at: string }>>([]);
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('notifications')
      .select('id, title, message, type, created_at')
      .order('created_at', { ascending: false })
      .limit(20);
    setHistory(data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_send_broadcast_notification', {
      p_title: title.trim(),
      p_message: message.trim(),
      p_target_role: targetRole,
    });
    setFeedback(error ? error.message : `Broadcast sent (${data ?? 0} recipient(s)).`);
    if (!error) {
      setTitle('');
      setMessage('');
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notification Management</h1>
        <p className="text-sm text-[#71717a]">Send targeted or emergency campus notifications</p>
      </div>

      {feedback && <div className="rounded-xl bg-white border border-[var(--border-default)] px-4 py-2.5 text-xs">{feedback}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h3 className="text-sm font-bold">Broadcast Notification</h3>
          <form onSubmit={handleSend} className="space-y-3">
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value as typeof targetRole)} className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm">
              <option value="all">All Students & Faculty</option>
              <option value="student">All Students</option>
              <option value="faculty">All Approved Faculty</option>
            </select>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification Title" className="h-10 w-full rounded-xl border border-[#d4d4d8] px-3 text-sm" required />
            <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Notification message..." className="w-full rounded-xl border border-[#d4d4d8] p-3 text-sm" required />
            <Button type="submit" className="w-full"><Send className="h-4 w-4" /> Send Broadcast</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#c94c4c]" />
            <h3 className="text-sm font-bold">Recent Notification History</h3>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#71717a]">No notifications logged yet.</p>
          ) : (
            history.map((h) => (
              <div key={h.id} className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <p className="font-semibold">{h.title}</p>
                <p className="text-[#71717a]">{h.message}</p>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
