-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 5: MONITORING & SECURITY AUTOMATION
-- ============================================================================

-- 1. Security & Operational Incidents Registry
create table if not exists public.monitoring_incidents (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'db_health', 'workflow_failure', 'approval_required',
    'deployment_failure', 'security_alert', 'backup_failure',
    'app_error', 'auth_failure'
  )),
  severity text not null check (severity in ('info', 'warning', 'high', 'critical')),
  title text not null,
  description text not null,
  source text not null default 'system',
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  acknowledged_by uuid references public.users(id) on delete set null,
  resolved_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_monitoring_incidents_status
  on public.monitoring_incidents(status, severity, created_at desc);

alter table public.monitoring_incidents enable row level security;

revoke all on table public.monitoring_incidents from public, anon, authenticated;
grant select on table public.monitoring_incidents to authenticated;

create policy "monitoring_incidents_admin_read" on public.monitoring_incidents
  for select using (public.is_admin());

-- 2. Application Error Tracking (Sanitized, no PII)
create table if not exists public.app_error_logs (
  id uuid primary key default gen_random_uuid(),
  app_surface text not null check (app_surface in ('campus-app', 'admin-portal')),
  user_role text,
  route text,
  error_message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_error_logs_created
  on public.app_error_logs(created_at desc);

alter table public.app_error_logs enable row level security;

revoke all on table public.app_error_logs from public, anon, authenticated;
grant select on table public.app_error_logs to authenticated;

create policy "app_error_logs_admin_read" on public.app_error_logs
  for select using (public.is_admin());

-- 3. Notify All Active Administrators Helper (SECURITY DEFINER)
create or replace function public.notify_admins(
  p_title text,
  p_message text,
  p_type text default 'security_alert',
  p_link text default '/automation'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  insert into public.notifications (user_id, title, message, type, link)
  select u.id, left(p_title, 160), left(p_message, 300), p_type, p_link
  from public.users u
  join public.admin_profiles ap on ap.user_id = u.id
  where u.role = 'admin'
    and u.account_status = 'active'
    and ap.account_status = 'active';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- 4. Automated Monitoring Triggers (Workflows, Deployments, Backups, Security)

-- 4a. Workflow failure & approval-required alerts
create or replace function public.trg_monitor_automation_execution()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wf_name text;
begin
  select name into v_wf_name from public.automation_workflows where id = new.workflow_id;

  if new.status = 'failed' and (tg_op = 'INSERT' or old.status <> 'failed') then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      'workflow_failure',
      'high',
      'Workflow Failed: ' || coalesce(v_wf_name, new.workflow_id::text),
      coalesce(new.error_message, 'Execution failed without error details.'),
      'automation',
      jsonb_build_object('execution_id', new.id, 'workflow_id', new.workflow_id)
    );
    perform public.notify_admins(
      'Workflow Failed: ' || coalesce(v_wf_name, 'Automation'),
      coalesce(new.error_message, 'An important automation workflow failed.'),
      'workflow_failure',
      '/automation'
    );
  elsif new.status = 'pending_approval' and tg_op = 'INSERT' then
    perform public.notify_admins(
      'Approval Required: ' || coalesce(v_wf_name, 'Workflow'),
      'A sensitive workflow execution is awaiting Super Admin review.',
      'approval_required',
      '/automation'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_automation_execution_monitor on public.automation_executions;
create trigger on_automation_execution_monitor
  after insert or update on public.automation_executions
  for each row execute function public.trg_monitor_automation_execution();

-- 4b. Deployment validation / deployment failure & approval alerts
create or replace function public.trg_monitor_deployment_release()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.ci_status = 'failed' then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      'deployment_failure',
      'high',
      'Deployment CI Validation Failed (' || new.commit_sha || ')',
      'Release for ' || new.target_app || ' reported CI failure.',
      'ci-cd',
      jsonb_build_object('release_id', new.id, 'commit_sha', new.commit_sha)
    );
    perform public.notify_admins(
      'Deployment Validation Failed',
      'Commit ' || new.commit_sha || ' (' || new.target_app || ') failed CI checks.',
      'deployment_failure',
      '/automation'
    );
  elsif tg_op = 'INSERT' and new.approval_status = 'pending_approval' then
    perform public.notify_admins(
      'Production Release Approval Required',
      'Commit ' || new.commit_sha || ' (' || new.target_app || ') is awaiting Super Admin approval.',
      'approval_required',
      '/automation'
    );
  elsif tg_op = 'UPDATE' and new.deployment_status = 'failed' and old.deployment_status <> 'failed' then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      'deployment_failure',
      'critical',
      'Production Deployment Failed (' || new.commit_sha || ')',
      'Target app ' || new.target_app || ' failed during production release.',
      'ci-cd',
      jsonb_build_object('release_id', new.id, 'commit_sha', new.commit_sha)
    );
    perform public.notify_admins(
      'Production Deployment Failed',
      'Commit ' || new.commit_sha || ' (' || new.target_app || ') failed in production.',
      'deployment_failure',
      '/automation'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_deployment_release_monitor on public.deployment_releases;
create trigger on_deployment_release_monitor
  after insert or update on public.deployment_releases
  for each row execute function public.trg_monitor_deployment_release();

-- 4c. Backup failure alert
create or replace function public.trg_monitor_backup_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not new.rls_ok or not new.storage_ok then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      'backup_failure',
      'critical',
      'Backup Verification Failed: ' || new.backup_label,
      coalesce(new.notes, 'RLS or storage checks failed during backup verification.'),
      'database',
      jsonb_build_object('backup_id', new.id, 'rls_ok', new.rls_ok, 'storage_ok', new.storage_ok)
    );
    perform public.notify_admins(
      'Backup Verification Unsuccessful',
      'Backup "' || new.backup_label || '" failed RLS or storage verification.',
      'backup_failure',
      '/automation'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_backup_verification_monitor on public.db_backup_verifications;
create trigger on_backup_verification_monitor
  after insert on public.db_backup_verifications
  for each row execute function public.trg_monitor_backup_verification();

-- 4d. Security anomaly alert from admin_activity_logs (rejected/failed auth & invitation attempts)
create or replace function public.trg_monitor_security_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('rejected', 'failed') then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      case when new.action like '%login%' or new.action like '%invitation%' then 'auth_failure' else 'security_alert' end,
      'warning',
      'Security Event: ' || new.action,
      'Actor ' || coalesce(new.actor_email, 'unknown') || ' triggered status ' || new.status,
      'auth',
      jsonb_build_object('log_id', new.id, 'action', new.action, 'details', new.details)
    );
    perform public.notify_admins(
      'Security Issue Detected: ' || new.action,
      'Actor ' || coalesce(new.actor_email, 'unknown') || ' recorded status: ' || new.status,
      'security_alert',
      '/automation'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_admin_activity_security_monitor on public.admin_activity_logs;
create trigger on_admin_activity_security_monitor
  after insert on public.admin_activity_logs
  for each row execute function public.trg_monitor_security_activity();

-- 5. Sanitized Client Error Telemetry RPC (Callable by authenticated users)
create or replace function public.report_client_error(
  p_app_surface text,
  p_route text,
  p_error_message text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  if auth.uid() is null then
    return;
  end if;
  if p_app_surface not in ('campus-app', 'admin-portal') then
    return;
  end if;

  select role::text into v_role from public.users where id = auth.uid();

  insert into public.app_error_logs (app_surface, user_role, route, error_message)
  values (p_app_surface, coalesce(v_role, 'unknown'), left(coalesce(p_route, '/'), 200), left(coalesce(p_error_message, 'Unknown error'), 500));
end;
$$;

-- 6. Incident Management RPC (Admin-only)
create or replace function public.update_monitoring_incident(
  p_incident_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;
  if p_status not in ('acknowledged', 'resolved') then
    raise exception 'Invalid incident status.';
  end if;

  update public.monitoring_incidents
  set status = p_status,
      acknowledged_by = case when p_status = 'acknowledged' then auth.uid() else acknowledged_by end,
      resolved_by = case when p_status = 'resolved' then auth.uid() else resolved_by end,
      resolved_at = case when p_status = 'resolved' then now() else resolved_at end
  where id = p_incident_id;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Incident not found.');
  end if;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'monitoring.incident_' || p_status,
    'monitoring_incidents',
    p_incident_id::text,
    'success'
  );

  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

-- 7. Comprehensive System Monitoring & Security Snapshot RPC (Admin-only)
create or replace function public.get_system_monitoring_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start timestamptz := clock_timestamp();
  v_tables integer;
  v_rls_tables integer;
  v_policies integer;
  v_buckets integer;
  v_private_buckets integer;
  v_latest_backup record;
  v_latest_release record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  select count(*) into v_tables from pg_tables where schemaname = 'public';
  select count(*) into v_rls_tables from pg_tables where schemaname = 'public' and rowsecurity = true;
  select count(*) into v_policies from pg_policies where schemaname = 'public';
  select count(*), count(*) filter (where public = false) into v_buckets, v_private_buckets from storage.buckets;

  -- Automatically raise db_health incident if any public table lacks RLS
  if v_rls_tables < v_tables then
    insert into public.monitoring_incidents (category, severity, title, description, source, metadata)
    values (
      'db_health',
      'critical',
      'RLS Disabled on Public Table(s)',
      format('%s of %s public tables have RLS enabled.', v_rls_tables, v_tables),
      'database',
      jsonb_build_object('public_tables', v_tables, 'rls_enabled', v_rls_tables)
    );
    perform public.notify_admins(
      'Database Health Check Failed',
      format('Only %s of %s public tables have RLS enabled.', v_rls_tables, v_tables),
      'db_health',
      '/automation'
    );
  end if;

  select backup_label, rls_ok, storage_ok, verified_at into v_latest_backup
  from public.db_backup_verifications order by verified_at desc limit 1;

  select commit_sha, target_app, approval_status, deployment_status, created_at into v_latest_release
  from public.deployment_releases order by created_at desc limit 1;

  return jsonb_build_object(
    'checked_at', now(),
    'database', jsonb_build_object(
      'connected', true,
      'latency_ms', round(extract(epoch from (clock_timestamp() - v_start)) * 1000, 2),
      'public_tables', v_tables,
      'rls_enabled_tables', v_rls_tables,
      'rls_policies', v_policies
    ),
    'storage', jsonb_build_object(
      'bucket_count', v_buckets,
      'private_buckets', v_private_buckets,
      'all_private', v_buckets > 0 and v_buckets = v_private_buckets
    ),
    'auth', jsonb_build_object(
      'active_students', (select count(*) from public.users where role = 'student' and account_status = 'active'),
      'active_faculty', (select count(*) from public.users where role = 'faculty' and account_status = 'active'),
      'active_admins', (select count(*) from public.admin_profiles where account_status = 'active'),
      'super_admins', (select count(*) from public.admin_profiles where account_status = 'active' and is_super_admin = true),
      'pending_faculty', (select count(*) from public.faculty where approval_status = 'pending'),
      'auth_failures_24h', (select count(*) from public.admin_activity_logs where status in ('rejected', 'failed') and created_at > now() - interval '24 hours')
    ),
    'workflows', jsonb_build_object(
      'total_executions', (select count(*) from public.automation_executions),
      'pending_approval', (select count(*) from public.automation_executions where status = 'pending_approval'),
      'failed_executions', (select count(*) from public.automation_executions where status = 'failed'),
      'completed_executions', (select count(*) from public.automation_executions where status = 'completed')
    ),
    'deployments', jsonb_build_object(
      'total_releases', (select count(*) from public.deployment_releases),
      'pending_approval', (select count(*) from public.deployment_releases where approval_status = 'pending_approval'),
      'failed_deployments', (select count(*) from public.deployment_releases where deployment_status = 'failed' or ci_status = 'failed'),
      'latest_commit', v_latest_release.commit_sha,
      'latest_status', v_latest_release.deployment_status
    ),
    'backups', jsonb_build_object(
      'latest_label', v_latest_backup.backup_label,
      'rls_ok', v_latest_backup.rls_ok,
      'storage_ok', v_latest_backup.storage_ok,
      'verified_at', v_latest_backup.verified_at
    ),
    'incidents', jsonb_build_object(
      'open_count', (select count(*) from public.monitoring_incidents where status = 'open'),
      'critical_open', (select count(*) from public.monitoring_incidents where status = 'open' and severity = 'critical')
    ),
    'errors_24h', (select count(*) from public.app_error_logs where created_at > now() - interval '24 hours')
  );
end;
$$;

grant execute on function public.report_client_error(text, text, text) to authenticated;
grant execute on function public.update_monitoring_incident(uuid, text) to authenticated;
grant execute on function public.get_system_monitoring_snapshot() to authenticated;
