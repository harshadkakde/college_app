import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export const notificationService = {
  async listNotifications(): Promise<NotificationItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('notifications')
      .select('id, title, message, type, is_read, link, created_at')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !data) return [];

    return data.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.is_read,
      link: n.link,
      createdAt: n.created_at,
    }));
  },

  async markAsRead(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  },

  async markAllAsRead(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  },

  isPushSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  async requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isPushSupported()) return 'unsupported';
    return window.Notification.requestPermission();
  },

  showBrowserNotification(title: string, body: string) {
    if (!this.isPushSupported() || window.Notification.permission !== 'granted') return;
    new window.Notification(title, {
      body,
      icon: '/icon.svg',
    });
  },
};
