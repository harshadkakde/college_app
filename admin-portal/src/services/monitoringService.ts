import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export interface SystemMonitoringSnapshot {
  checked_at: string;
  database: {
    connected: boolean;
    latency_ms: number;
    public_tables: number;
    rls_enabled_tables: number;
    rls_policies: number;
  };
  storage: {
    bucket_count: number;
    private_buckets: number;
    all_private: boolean;
  };
  auth: {
    active_students: number;
    active_faculty: number;
    active_admins: number;
    super_admins: number;
    pending_faculty: number;
    auth_failures_24h: number;
  };
  workflows: {
    total_executions: number;
    pending_approval: number;
    failed_executions: number;
    completed_executions: number;
  };
  deployments: {
    total_releases: number;
    pending_approval: number;
    failed_deployments: number;
    latest_commit: string | null;
    latest_status: string | null;
  };
  backups: {
    latest_label: string | null;
    rls_ok: boolean | null;
    storage_ok: boolean | null;
    verified_at: string | null;
  };
  incidents: {
    open_count: number;
    critical_open: number;
  };
  errors_24h: number;
}

export interface MonitoringIncident {
  id: string;
  category: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  title: string;
  description: string;
  source: string;
  status: 'open' | 'acknowledged' | 'resolved';
  created_at: string;
  resolved_at: string | null;
}

export interface ApprovalHistoryItem {
  id: string;
  decision: string;
  decided_by: string | null;
  notes: string | null;
  elevated_confirmed: boolean;
  decided_at: string;
  execution_id: string;
}

export interface AppErrorLogRow {
  id: string;
  app_surface: string;
  user_role: string | null;
  route: string | null;
  error_message: string;
  created_at: string;
}

export interface EndpointProbeResult {
  apiHealthy: boolean;
  apiLatencyMs: number;
  authHealthy: boolean;
  checkedAt: string;
}

export const monitoringService = {
  async getSnapshot(): Promise<SystemMonitoringSnapshot | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.rpc('get_system_monitoring_snapshot');
    if (error || !data) return null;
    return data as SystemMonitoringSnapshot;
  },

  async listIncidents(): Promise<MonitoringIncident[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('monitoring_incidents')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    return (data as MonitoringIncident[]) ?? [];
  },

  async updateIncident(id: string, status: 'acknowledged' | 'resolved'): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false, message: 'Supabase not configured.' };
    const { data, error } = await supabase.rpc('update_monitoring_incident', {
      p_incident_id: id,
      p_status: status,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: Boolean(data?.ok), message: data?.message ?? `Incident ${status}.` };
  },

  async listApprovalHistory(): Promise<ApprovalHistoryItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('automation_approvals')
      .select('id, decision, decided_by, notes, elevated_confirmed, decided_at, execution_id')
      .order('decided_at', { ascending: false })
      .limit(30);
    return (data as ApprovalHistoryItem[]) ?? [];
  },

  async listErrorLogs(): Promise<AppErrorLogRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('app_error_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    return (data as AppErrorLogRow[]) ?? [];
  },

  async probeLiveEndpoints(): Promise<EndpointProbeResult> {
    const start = performance.now();
    if (!isSupabaseConfigured || !supabase) {
      return { apiHealthy: false, apiLatencyMs: 0, authHealthy: false, checkedAt: new Date().toISOString() };
    }
    const [{ error: apiErr }, { error: authErr }] = await Promise.all([
      supabase.from('feature_flags').select('key').limit(1),
      supabase.auth.getSession(),
    ]);
    return {
      apiHealthy: !apiErr,
      apiLatencyMs: Math.round(performance.now() - start),
      authHealthy: !authErr,
      checkedAt: new Date().toISOString(),
    };
  },

  buildOperationalReportCsv(params: {
    snapshot: SystemMonitoringSnapshot | null;
    incidents: MonitoringIncident[];
    approvals: ApprovalHistoryItem[];
    errors: AppErrorLogRow[];
  }): string {
    const lines: string[] = ['section,key,status_or_severity,detail,timestamp'];
    if (params.snapshot) {
      lines.push(`database,rls_coverage,${params.snapshot.database.rls_enabled_tables}/${params.snapshot.database.public_tables},latency_${params.snapshot.database.latency_ms}ms,${params.snapshot.checked_at}`);
      lines.push(`storage,buckets,${params.snapshot.storage.private_buckets}/${params.snapshot.storage.bucket_count},all_private_${params.snapshot.storage.all_private},${params.snapshot.checked_at}`);
      lines.push(`workflows,executions,failed_${params.snapshot.workflows.failed_executions},completed_${params.snapshot.workflows.completed_executions},${params.snapshot.checked_at}`);
      lines.push(`deployments,releases,failed_${params.snapshot.deployments.failed_deployments},latest_${params.snapshot.deployments.latest_status ?? 'none'},${params.snapshot.checked_at}`);
    }
    for (const inc of params.incidents) {
      lines.push(`incident,"${inc.title.replace(/"/g, '""')}",${inc.severity}/${inc.status},"${inc.description.replace(/"/g, '""')}",${inc.created_at}`);
    }
    for (const ap of params.approvals) {
      lines.push(`approval,${ap.execution_id},${ap.decision},elevated_${ap.elevated_confirmed},${ap.decided_at}`);
    }
    for (const err of params.errors) {
      lines.push(`app_error,${err.app_surface},${err.user_role ?? 'unknown'},"${err.error_message.replace(/"/g, '""')}",${err.created_at}`);
    }
    return lines.join('\n');
  },
};
