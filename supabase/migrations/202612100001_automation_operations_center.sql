-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 2: AUTOMATION & OPERATIONS CENTER
-- ============================================================================

-- 1. Workflow Definitions
create table if not exists public.automation_workflows (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  module text not null check (module in (
    'database', 'users', 'academic', 'attendance', 'content', 'notifications', 'deployment', 'security'
  )),
  description text not null,
  approval_policy text not null default 'requires_approval'
    check (approval_policy in ('automatic', 'requires_approval', 'restricted')),
  prevent_self_approval boolean not null default true,
  requires_elevated_auth boolean not null default false,
  schedule_cron text,
  is_enabled boolean not null default true,
  max_retries smallint not null default 3 check (max_retries between 0 and 10),
  config jsonb not null default '{}'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_automation_workflows_updated_at
  before update on public.automation_workflows
  for each row execute function public.set_updated_at();

-- 2. Workflow Execution Records (with Idempotency Key & 8 Lifecycle Statuses)
create table if not exists public.automation_executions (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.automation_workflows(id) on delete cascade,
  idempotency_key text not null unique,
  status text not null default 'draft'
    check (status in (
      'draft', 'pending_approval', 'approved', 'rejected',
      'executing', 'completed', 'failed', 'cancelled'
    )),
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error_message text,
  attempt_count smallint not null default 0,
  max_attempts smallint not null default 3,
  requested_by uuid references public.users(id) on delete set null,
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  rejected_by uuid references public.users(id) on delete set null,
  rejected_at timestamptz,
  rejection_reason text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_automation_executions_status
  on public.automation_executions(status, created_at desc);
create index if not exists idx_automation_executions_workflow
  on public.automation_executions(workflow_id, created_at desc);

create trigger trg_automation_executions_updated_at
  before update on public.automation_executions
  for each row execute function public.set_updated_at();

-- 3. Approval Decisions
create table if not exists public.automation_approvals (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null references public.automation_executions(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected', 'cancelled')),
  decided_by uuid not null references public.users(id) on delete restrict,
  notes text,
  elevated_confirmed boolean not null default false,
  decided_at timestamptz not null default now()
);

create index if not exists idx_automation_approvals_exec
  on public.automation_approvals(execution_id, decided_at desc);

-- 4. Execution Logs
create table if not exists public.automation_execution_logs (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null references public.automation_executions(id) on delete cascade,
  level text not null default 'info' check (level in ('info', 'warn', 'error')),
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_automation_logs_exec
  on public.automation_execution_logs(execution_id, created_at asc);

-- 5. Enable Strict RLS
alter table public.automation_workflows enable row level security;
alter table public.automation_executions enable row level security;
alter table public.automation_approvals enable row level security;
alter table public.automation_execution_logs enable row level security;

create policy "automation_workflows_admin_read" on public.automation_workflows
  for select using (public.is_admin());
create policy "automation_workflows_super_admin_write" on public.automation_workflows
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "automation_executions_admin_read" on public.automation_executions
  for select using (public.is_admin());

create policy "automation_approvals_admin_read" on public.automation_approvals
  for select using (public.is_admin());

create policy "automation_logs_admin_read" on public.automation_execution_logs
  for select using (public.is_admin());

-- 6. Seed Default Operational Workflows
insert into public.automation_workflows
  (key, name, module, description, approval_policy, prevent_self_approval, requires_elevated_auth, schedule_cron)
values
  ('db_schema_health_check', 'Database Schema & RLS Health Audit', 'database', 'Inspect public schema tables, RLS status, and migration synchronization.', 'automatic', false, false, '0 */6 * * *'),
  ('user_master_reconcile', 'Student Master Record Reconciliation', 'users', 'Verify pending student registrations against authorized master records.', 'requires_approval', true, false, null),
  ('faculty_pending_digest', 'Pending Faculty Approval Digest', 'users', 'Compile pending faculty accounts awaiting Super Admin verification.', 'automatic', false, false, '0 9 * * *'),
  ('academic_session_rollover', 'Academic Session & Semester Rollover', 'academic', 'Promote active academic session configuration and archive completed terms.', 'restricted', true, true, null),
  ('attendance_low_alert_scan', 'Low Attendance Alert Scan (< 75%)', 'attendance', 'Identify students below 75% attendance and queue warning notifications.', 'requires_approval', false, false, '0 18 * * 1-5'),
  ('content_archive_expired_notices', 'Archive Expired Campus Notices', 'content', 'Automatically archive notices whose expiry timestamp has passed.', 'automatic', false, false, '0 0 * * *'),
  ('notification_campus_broadcast', 'Targeted Campus Notification Dispatch', 'notifications', 'Deliver targeted announcements to students, faculty, or departments.', 'requires_approval', true, false, null),
  ('security_session_audit', 'Security & Failed Login Anomaly Scan', 'security', 'Scan admin_activity_logs for repeated failed logins or invitation attempts.', 'automatic', false, false, '0 * * * *'),
  ('deployment_config_verify', 'Production Environment & Deployment Check', 'deployment', 'Verify system_settings, feature_flags, and deployment readiness.', 'restricted', true, true, null)
on conflict (key) do nothing;

-- ============================================================================
-- SERVER-SIDE APPROVAL & EXECUTION ENGINE RPCs
-- ============================================================================

-- A. Request Workflow Execution (Idempotent, Policy-Aware)
create or replace function public.request_automation_execution(
  p_workflow_key text,
  p_payload jsonb default '{}'::jsonb,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_wf public.automation_workflows%rowtype;
  v_idem text := coalesce(nullif(trim(p_idempotency_key), ''), gen_random_uuid()::text);
  v_existing public.automation_executions%rowtype;
  v_initial_status text;
  v_exec_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  -- Idempotency check: prevent duplicate execution
  select * into v_existing
  from public.automation_executions
  where idempotency_key = v_idem
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', true,
      'deduplicated', true,
      'execution_id', v_existing.id,
      'status', v_existing.status
    );
  end if;

  select * into v_wf
  from public.automation_workflows
  where key = p_workflow_key
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Workflow not found.');
  end if;

  if not v_wf.is_enabled then
    return jsonb_build_object('ok', false, 'message', 'Workflow is currently disabled.');
  end if;

  v_initial_status := case
    when v_wf.approval_policy = 'automatic' then 'approved'
    else 'pending_approval'
  end;

  insert into public.automation_executions (
    workflow_id, idempotency_key, status, payload, max_attempts, requested_by,
    approved_by, approved_at
  ) values (
    v_wf.id,
    v_idem,
    v_initial_status,
    coalesce(p_payload, '{}'::jsonb),
    v_wf.max_retries,
    v_uid,
    case when v_initial_status = 'approved' then v_uid else null end,
    case when v_initial_status = 'approved' then now() else null end
  )
  returning id into v_exec_id;

  insert into public.automation_execution_logs (execution_id, level, message, metadata)
  values (
    v_exec_id,
    'info',
    'Execution requested under policy: ' || v_wf.approval_policy,
    jsonb_build_object('requested_by', v_uid, 'initial_status', v_initial_status)
  );

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = v_uid limit 1),
    (select email from public.users where id = v_uid),
    'automation.requested',
    'automation_executions',
    v_exec_id::text,
    'success',
    jsonb_build_object('workflow_key', p_workflow_key, 'status', v_initial_status)
  );

  return jsonb_build_object('ok', true, 'execution_id', v_exec_id, 'status', v_initial_status);
end;
$$;

-- B. Decide Approval (Server-Side Self-Approval Guard & Elevated Auth Check)
create or replace function public.decide_automation_execution(
  p_execution_id uuid,
  p_decision text,
  p_notes text default null,
  p_elevated_confirmed boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_exec public.automation_executions%rowtype;
  v_wf public.automation_workflows%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  if p_decision not in ('approved', 'rejected', 'cancelled') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_exec
  from public.automation_executions
  where id = p_execution_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Execution record not found.');
  end if;

  if v_exec.status <> 'pending_approval' then
    return jsonb_build_object('ok', false, 'message', 'Execution is not pending approval (current: ' || v_exec.status || ').');
  end if;

  select * into v_wf from public.automation_workflows where id = v_exec.workflow_id;

  if v_wf.requires_elevated_auth and not public.is_super_admin() then
    raise exception 'Elevated authorization required: Only Super Admin can approve restricted workflows.';
  end if;

  if v_wf.requires_elevated_auth and p_decision = 'approved' and not p_elevated_confirmed then
    return jsonb_build_object('ok', false, 'message', 'Additional confirmation required for high-risk operation.');
  end if;

  if p_decision = 'approved' and v_wf.prevent_self_approval and v_exec.requested_by = v_uid then
    return jsonb_build_object('ok', false, 'message', 'Self-approval is prohibited for this workflow.');
  end if;

  update public.automation_executions
  set status = p_decision,
      approved_by = case when p_decision = 'approved' then v_uid else approved_by end,
      approved_at = case when p_decision = 'approved' then now() else approved_at end,
      rejected_by = case when p_decision = 'rejected' then v_uid else rejected_by end,
      rejected_at = case when p_decision = 'rejected' then now() else rejected_at end,
      rejection_reason = case when p_decision = 'rejected' then p_notes else rejection_reason end
  where id = p_execution_id;

  insert into public.automation_approvals (execution_id, decision, decided_by, notes, elevated_confirmed)
  values (p_execution_id, p_decision, v_uid, p_notes, p_elevated_confirmed);

  insert into public.automation_execution_logs (execution_id, level, message, metadata)
  values (p_execution_id, 'info', 'Decision recorded: ' || p_decision, jsonb_build_object('decided_by', v_uid, 'notes', p_notes));

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = v_uid limit 1),
    (select email from public.users where id = v_uid),
    'automation.' || p_decision,
    'automation_executions',
    p_execution_id::text,
    'success',
    jsonb_build_object('workflow_key', v_wf.key)
  );

  return jsonb_build_object('ok', true, 'status', p_decision);
end;
$$;

-- C. Execute Approved Workflow Atomically (Prevents Duplicate Execution)
create or replace function public.run_approved_execution(p_execution_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exec public.automation_executions%rowtype;
  v_wf public.automation_workflows%rowtype;
  v_result jsonb := '{}'::jsonb;
  v_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  select * into v_exec
  from public.automation_executions
  where id = p_execution_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Execution not found.');
  end if;

  if v_exec.status <> 'approved' then
    return jsonb_build_object('ok', false, 'message', 'Execution must be in approved state (current: ' || v_exec.status || ').');
  end if;

  select * into v_wf from public.automation_workflows where id = v_exec.workflow_id;

  update public.automation_executions
  set status = 'executing',
      started_at = now(),
      attempt_count = attempt_count + 1
  where id = p_execution_id;

  insert into public.automation_execution_logs (execution_id, level, message)
  values (p_execution_id, 'info', 'Executing workflow: ' || v_wf.key);

  if v_wf.key = 'db_schema_health_check' then
    select jsonb_build_object(
      'public_tables', (select count(*) from information_schema.tables where table_schema = 'public'),
      'rls_enabled_tables', (select count(*) from pg_tables where schemaname = 'public' and rowsecurity = true)
    ) into v_result;
  elsif v_wf.key = 'content_archive_expired_notices' then
    update public.notices
    set is_archived = true
    where expires_at is not null and expires_at < now() and is_archived = false;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('archived_notices', v_count);
  elsif v_wf.key = 'faculty_pending_digest' then
    select jsonb_build_object(
      'pending_faculty', (select count(*) from public.faculty where approval_status = 'pending')
    ) into v_result;
  elsif v_wf.key = 'security_session_audit' then
    select jsonb_build_object(
      'recent_failures_24h', (
        select count(*) from public.admin_activity_logs
        where status in ('rejected', 'failed') and created_at > now() - interval '24 hours'
      )
    ) into v_result;
  else
    v_result := jsonb_build_object('executed_workflow', v_wf.key, 'payload', v_exec.payload);
  end if;

  update public.automation_executions
  set status = 'completed',
      result = v_result,
      finished_at = now()
  where id = p_execution_id;

  insert into public.automation_execution_logs (execution_id, level, message, metadata)
  values (p_execution_id, 'info', 'Workflow completed successfully.', v_result);

  return jsonb_build_object('ok', true, 'status', 'completed', 'result', v_result);
exception when others then
  update public.automation_executions
  set status = 'failed',
      error_message = sqlerrm,
      finished_at = now()
  where id = p_execution_id;

  insert into public.automation_execution_logs (execution_id, level, message)
  values (p_execution_id, 'error', sqlerrm);

  return jsonb_build_object('ok', false, 'status', 'failed', 'message', sqlerrm);
end;
$$;

-- D. Retry Failed Execution
create or replace function public.retry_automation_execution(p_execution_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exec public.automation_executions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  select * into v_exec from public.automation_executions where id = p_execution_id for update;
  if not found or v_exec.status <> 'failed' then
    return jsonb_build_object('ok', false, 'message', 'Only failed executions can be retried.');
  end if;

  if v_exec.attempt_count >= v_exec.max_attempts then
    return jsonb_build_object('ok', false, 'message', 'Maximum retry limit reached.');
  end if;

  update public.automation_executions
  set status = 'approved',
      error_message = null
  where id = p_execution_id;

  return public.run_approved_execution(p_execution_id);
end;
$$;

-- E. Database Health Inspector RPC (Read-Only)
create or replace function public.get_database_health_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  return jsonb_build_object(
    'public_table_count', (select count(*) from information_schema.tables where table_schema = 'public'),
    'rls_enabled_count', (select count(*) from pg_tables where schemaname = 'public' and rowsecurity = true),
    'tables', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'table_name', t.tablename,
        'rls_enabled', t.rowsecurity
      ) order by t.tablename), '[]'::jsonb)
      from pg_tables t
      where t.schemaname = 'public'
    )
  );
end;
$$;

grant execute on function public.request_automation_execution(text, jsonb, text) to authenticated;
grant execute on function public.decide_automation_execution(uuid, text, text, boolean) to authenticated;
grant execute on function public.run_approved_execution(uuid) to authenticated;
grant execute on function public.retry_automation_execution(uuid) to authenticated;
grant execute on function public.get_database_health_report() to authenticated;
