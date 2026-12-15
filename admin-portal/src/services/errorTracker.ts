import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

let installed = false;

export function installErrorTracker() {
  if (installed || typeof window === 'undefined' || !isSupabaseConfigured || !supabase) return;
  installed = true;

  const report = (msg: string) => {
    void supabase?.rpc('report_client_error', {
      p_app_surface: 'admin-portal',
      p_route: window.location.pathname,
      p_error_message: msg.slice(0, 450),
    });
  };

  window.addEventListener('error', (ev) => {
    if (ev.message) report(ev.message);
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reason = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'Unhandled promise rejection');
    report(reason);
  });
}
