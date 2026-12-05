import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { notificationService, type NotificationItem } from '@/services/notificationService';
import { cn } from '@/utils/cn';

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [pushPerm, setPushPerm] = useState<string>(() =>
    notificationService.isPushSupported() ? window.Notification.permission : 'unsupported'
  );

  const load = async () => {
    const data = await notificationService.listNotifications();
    setItems(data);
  };

  useEffect(() => {
    load();
  }, []);

  const unreadCount = items.filter((i) => !i.isRead).length;

  const handleEnablePush = async () => {
    const res = await notificationService.requestPushPermission();
    setPushPerm(res);
    if (res === 'granted') {
      notificationService.showBrowserNotification(
        'BIST Campus Connect',
        'Push notifications are now enabled for academic updates.'
      );
    }
  };

  const handleMarkAll = async () => {
    await notificationService.markAllAsRead();
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await notificationService.markAsRead(item.id);
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i))
      );
    }
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Notification Center"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--text-primary)] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-[var(--color-primary-foreground)]">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--card-border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
                <div>
                  <h3 className="text-sm font-semibold">Notifications</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {unreadCount} unread
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pushPerm === 'default' && (
                    <button
                      type="button"
                      onClick={handleEnablePush}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary-soft)] px-2 py-1 text-[11px] font-medium text-[var(--color-primary)] cursor-pointer"
                    >
                      <BellRing className="h-3 w-3" /> Enable Push
                    </button>
                  )}
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAll}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Read all
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {items.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[var(--text-muted)]">
                    You have no notifications right now.
                  </p>
                ) : (
                  items.map((item) => (
                    <Link
                      key={item.id}
                      to={item.link || '#'}
                      onClick={() => handleItemClick(item)}
                      className={cn(
                        'block px-4 py-3 transition-colors hover:bg-[var(--state-hover)]',
                        !item.isRead && 'bg-[var(--color-primary-soft)]/35'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                        {new Date(item.createdAt).toLocaleString('en-IN')}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
