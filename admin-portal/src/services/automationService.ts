import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export type ApprovalPolicy = 'automatic' | 'requires_approval' | 'restricted';

export type ExecutionStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface AutomationWorkflow {
  id: string;
  key: string;
  name: string;
  module: string;
  description: string;
  approval_policy: ApprovalPolicy;
  prevent_self_approval: boolean;
  requires_elevated_auth: boolean;
  schedule_cron: string | null;
  is_enabled: boolean;
  max_retries: number;
}

export interface AutomationExecution {
  id: string;
  workflow_id: string;
  idempotency_key: string;
  status: ExecutionStatus;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error_message: string | null;
  attempt_count: number;
  max_attempts: number;
  requested_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejection_reason: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  workflow?: {
    key: string;
    name: string;
    module: string;
    approval_policy: ApprovalPolicy;
    prevent_self_approval: boolean;
    requires_elevated_auth: boolean;
  };
}

export interface AutomationLogRow {
  id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DbHealthReport {
  connected?: boolean;
  latency_ms?: number;
  public_table_count: number;
  rls_enabled_count: number;
  rls_policy_count?: number;
  missing_tables?: string[];
  storage_buckets?: Array<{ id: string; public: boolean; file_size_limit: number | null }>;
  tables: Array<{ table_name: string; rls_enabled: boolean; policy_count?: number }>;
}

export interface MigrationPlanRow {
  id: string;
  version: string;
  filename: string;
  checksum_sha256: string;
  sql_preview: string;
  destructive_statements: string[];
  has_destructive_sql: boolean;
  schema_drift_notes: string | null;
  status: string;
  requested_by: string | null;
  created_at: string;
}

export interface BackupVerificationRow {
  id: string;
  backup_label: string;
  storage_ok: boolean;
  rls_ok: boolean;
  table_count: number;
  notes: string | null;
  verified_at: string;
}

export interface DeploymentReleaseRow {
  id: string;
  commit_sha: string;
  commit_message: string;
  target_app: 'both' | 'campus-app' | 'admin-portal';
  changed_files: string[];
  migration_files: string[];
  ci_status: 'pending' | 'passed' | 'failed';
  test_summary: string | null;
  release_notes: string;
  approval_status: 'pending_approval' | 'approved' | 'rejected';
  deployment_status: 'queued' | 'deploying' | 'succeeded' | 'failed' | 'rolled_back';
  deployment_url: string | null;
  health_check_result: Record<string, unknown> | null;
  requested_by: string | null;
  approved_at: string | null;
  deployed_at: string | null;
  created_at: string;
}

export const automationService = {
  async listWorkflows(): Promise<AutomationWorkflow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('automation_workflows')
      .select('*')
      .order('module')
      .order('name');
    return (data as AutomationWorkflow[]) ?? [];
  },

  async listExecutions(): Promise<AutomationExecution[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('automation_executions')
      .select(`
        *,
        workflow:automation_workflows ( key, name, module, approval_policy, prevent_self_approval, requires_elevated_auth )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    return (data ?? []).map((e) => ({
      ...(e as AutomationExecution),
      workflow: Array.isArray(e.workflow) ? e.workflow[0] : e.workflow,
    }));
  },

  async getExecutionLogs(executionId: string): Promise<AutomationLogRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('automation_execution_logs')
      .select('*')
      .eq('execution_id', executionId)
      .order('created_at', { ascending: true });
    return (data as AutomationLogRow[]) ?? [];
  },

  async requestExecution(
    workflowKey: string,
    payload: Record<string, unknown> = {},
    idempotencyKey?: string
  ): Promise<{ ok: boolean; execution_id?: string; status?: string; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in admin-portal/.env.local.' };
    }
    const idem = idempotencyKey || `${workflowKey}:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`;
    const { data, error } = await supabase.rpc('request_automation_execution', {
      p_workflow_key: workflowKey,
      p_payload: payload,
      p_idempotency_key: idem,
    });
    if (error) return { ok: false, message: error.message };

    // If automatic policy immediately approved it, run execution
    if (data?.ok && data?.status === 'approved' && data?.execution_id) {
      return this.runApprovedExecution(data.execution_id as string);
    }

    return {
      ok: Boolean(data?.ok),
      execution_id: data?.execution_id,
      status: data?.status,
      message: data?.message ?? `Execution queued (${data?.status}).`,
    };
  },

  async decideExecution(
    executionId: string,
    decision: 'approved' | 'rejected' | 'cancelled',
    notes = '',
    elevatedConfirmed = false
  ): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { data, error } = await supabase.rpc('decide_automation_execution', {
      p_execution_id: executionId,
      p_decision: decision,
      p_notes: notes || null,
      p_elevated_confirmed: elevatedConfirmed,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: Boolean(data?.ok), message: data?.message ?? `Execution ${decision}.` };
  },

  async runApprovedExecution(executionId: string): Promise<{ ok: boolean; status?: string; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { data, error } = await supabase.rpc('run_approved_execution', {
      p_execution_id: executionId,
    });
    if (error) return { ok: false, message: error.message };
    return {
      ok: Boolean(data?.ok),
      status: data?.status,
      message: data?.message ?? `Execution ${data?.status}.`,
    };
  },

  async retryExecution(executionId: string): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { data, error } = await supabase.rpc('retry_automation_execution', {
      p_execution_id: executionId,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: Boolean(data?.ok), message: data?.message ?? 'Retry finished.' };
  },

  async updateWorkflowSettings(
    workflowId: string,
    updates: Partial<Pick<AutomationWorkflow, 'approval_policy' | 'prevent_self_approval' | 'requires_elevated_auth' | 'is_enabled' | 'schedule_cron' | 'max_retries'>>
  ): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { error } = await supabase
      .from('automation_workflows')
      .update(updates)
      .eq('id', workflowId);
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Workflow policy saved.' };
  },

  async getDatabaseHealthReport(): Promise<DbHealthReport | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.rpc('get_database_health_report');
    if (error || !data) return null;
    return data as DbHealthReport;
  },

  async listMigrationPlans(): Promise<MigrationPlanRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('db_migration_plans')
      .select('*')
      .order('created_at', { ascending: false });
    return (data as MigrationPlanRow[]) ?? [];
  },

  async submitMigrationPlan(params: {
    version: string;
    filename: string;
    checksum: string;
    sqlPreview: string;
    expectedTables: string[];
    destructiveStatements: string[];
    driftNotes: string;
  }): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { error } = await supabase.rpc('submit_migration_plan', {
      p_version: params.version,
      p_filename: params.filename,
      p_checksum: params.checksum,
      p_sql_preview: params.sqlPreview,
      p_expected_tables: params.expectedTables,
      p_destructive_statements: params.destructiveStatements,
      p_drift_notes: params.driftNotes,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Migration plan submitted for Super Admin approval.' };
  },

  async decideMigrationPlan(planId: string, decision: 'approved' | 'rejected'): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false, message: 'Supabase not configured.' };
    const { data, error } = await supabase.rpc('decide_migration_plan', {
      p_plan_id: planId,
      p_decision: decision,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: Boolean(data?.ok), message: data?.message ?? `Migration plan ${decision}.` };
  },

  async listBackupVerifications(): Promise<BackupVerificationRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('db_backup_verifications')
      .select('*')
      .order('verified_at', { ascending: false })
      .limit(10);
    return (data as BackupVerificationRow[]) ?? [];
  },

  async recordBackupVerification(
    label: string,
    notes: string,
    health: DbHealthReport | null
  ): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false, message: 'Supabase not configured.' };
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('db_backup_verifications').insert({
      backup_label: label,
      verified_by: user?.id ?? null,
      storage_ok: (health?.storage_buckets?.length ?? 0) >= 6,
      rls_ok: Boolean(health && health.rls_enabled_count === health.public_table_count),
      table_count: health?.public_table_count ?? 0,
      notes,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Backup verification recorded.' };
  },

  async listDeploymentReleases(): Promise<DeploymentReleaseRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('deployment_releases')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    return (data as DeploymentReleaseRow[]) ?? [];
  },

  async requestDeploymentRelease(params: {
    commitSha: string;
    commitMessage: string;
    targetApp: 'both' | 'campus-app' | 'admin-portal';
    changedFiles: string[];
    migrationFiles: string[];
    ciStatus: 'pending' | 'passed' | 'failed';
    testSummary: string;
    releaseNotes: string;
  }): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false, message: 'Supabase not configured.' };
    const { error } = await supabase.rpc('request_deployment_release', {
      p_commit_sha: params.commitSha,
      p_commit_message: params.commitMessage,
      p_target_app: params.targetApp,
      p_changed_files: params.changedFiles,
      p_migration_files: params.migrationFiles,
      p_ci_status: params.ciStatus,
      p_test_summary: params.testSummary,
      p_release_notes: params.releaseNotes,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Manual release request queued for Super Admin approval.' };
  },

  async decideDeploymentRelease(releaseId: string, decision: 'approved' | 'rejected'): Promise<{ ok: boolean; message?: string }> {
    if (!isSupabaseConfigured || !supabase) return { ok: false, message: 'Supabase not configured.' };
    const { data, error } = await supabase.rpc('decide_deployment_release', {
      p_release_id: releaseId,
      p_decision: decision,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: Boolean(data?.ok), message: data?.message ?? `Release ${decision}.` };
  },
};
