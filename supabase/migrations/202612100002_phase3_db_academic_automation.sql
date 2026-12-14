-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 3: DATABASE & ACADEMIC AUTOMATION
-- ============================================================================

-- 1. Migration Plans & Execution History (Never auto-marked applied)
create table if not exists public.db_migration_plans (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  filename text not null,
  checksum_sha256 text not null,
  sql_preview text not null,
  expected_tables text[] not null default '{}',
  destructive_statements text[] not null default '{}',
  has_destructive_sql boolean not null default false,
  schema_drift_notes text,
  status text not null default 'pending_approval'
    check (status in ('draft', 'pending_approval', 'approved', 'rejected', 'executed', 'failed')),
  requested_by uuid references public.users(id) on delete set null,
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  executed_at timestamptz,
  verification_result jsonb,
  created_at timestamptz not null default now()
);

alter table public.db_migration_plans enable row level security;
create policy "db_migration_plans_admin_read" on public.db_migration_plans
  for select using (public.is_admin());

-- 2. Backup Verification Records
create table if not exists public.db_backup_verifications (
  id uuid primary key default gen_random_uuid(),
  backup_label text not null,
  verified_by uuid references public.users(id) on delete set null,
  storage_ok boolean not null default false,
  rls_ok boolean not null default false,
  table_count integer not null default 0,
  notes text,
  verified_at timestamptz not null default now()
);

alter table public.db_backup_verifications enable row level security;

revoke all on table public.db_backup_verifications from public, anon, authenticated;
grant select, insert on table public.db_backup_verifications to authenticated;

drop policy if exists "db_backup_verifications_admin" on public.db_backup_verifications;
create policy "db_backup_verifications_admin_read" on public.db_backup_verifications
  for select using (public.is_admin());
create policy "db_backup_verifications_super_admin_insert" on public.db_backup_verifications
  for insert with check (public.is_super_admin() and verified_by = auth.uid());

-- 3. Seed Additional Academic & Content Workflows (All Approval-Gated)
insert into public.automation_workflows
  (key, name, module, description, approval_policy, prevent_self_approval, requires_elevated_auth)
values
  ('academic_student_subject_alloc', 'Bulk Student-Subject Allocation', 'academic', 'Map enrolled students in a branch/semester to their semester subjects.', 'requires_approval', true, false),
  ('academic_faculty_subject_alloc', 'Faculty-Subject Allocation', 'academic', 'Assign approved faculty members to subjects and sections.', 'requires_approval', true, false),
  ('attendance_authorized_correction', 'Authorized Attendance Correction', 'attendance', 'Transaction-safe attendance correction preserving original status and audit history.', 'requires_approval', true, false),
  ('content_moderate_notes', 'Batch Notes Moderation', 'content', 'Approve or reject pending study materials under moderation policy.', 'requires_approval', false, false),
  ('content_schedule_notice', 'Scheduled Notice Publication', 'content', 'Publish a scheduled campus notice with target audience and expiry.', 'requires_approval', false, false)
on conflict (key) do nothing;

-- 4. Enhanced Database Health Report (Missing Tables, RLS Policies, Storage Buckets, Latency)
create or replace function public.get_database_health_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_start timestamptz := clock_timestamp();
  v_expected text[] := array[
    'users', 'departments', 'branches', 'academic_sessions', 'semesters',
    'students', 'faculty', 'subjects', 'student_subjects', 'faculty_subjects',
    'attendance_sessions', 'attendance_records', 'attendance_corrections',
    'study_materials', 'notices', 'fees', 'fee_payments', 'scholarships',
    'notifications', 'assignments', 'submissions', 'audit_logs',
    'admin_profiles', 'admin_invitations', 'admin_permissions', 'admin_activity_logs',
    'academic_calendar_events', 'rgpv_resources', 'registration_requests',
    'system_settings', 'feature_flags', 'automation_workflows',
    'automation_executions', 'automation_approvals', 'automation_execution_logs',
    'db_migration_plans', 'db_backup_verifications'
  ];
  v_missing text[];
  v_storage_buckets jsonb;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  select coalesce(array_agg(e), '{}')
  into v_missing
  from unnest(v_expected) as e
  where not exists (
    select 1 from pg_tables t
    where t.schemaname = 'public' and t.tablename = e
  );

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id,
    'public', b.public,
    'file_size_limit', b.file_size_limit
  ) order by b.id), '[]'::jsonb)
  into v_storage_buckets
  from storage.buckets b;

  return jsonb_build_object(
    'connected', true,
    'latency_ms', round(extract(epoch from (clock_timestamp() - v_start)) * 1000, 2),
    'public_table_count', (select count(*) from information_schema.tables where table_schema = 'public'),
    'rls_enabled_count', (select count(*) from pg_tables where schemaname = 'public' and rowsecurity = true),
    'rls_policy_count', (select count(*) from pg_policies where schemaname = 'public'),
    'missing_tables', to_jsonb(v_missing),
    'storage_buckets', v_storage_buckets,
    'tables', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'table_name', t.tablename,
        'rls_enabled', t.rowsecurity,
        'policy_count', (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename)
      ) order by t.tablename), '[]'::jsonb)
      from pg_tables t
      where t.schemaname = 'public'
    )
  );
end;
$$;

-- 5. Migration Plan Submission & Super Admin Approval RPCs
create or replace function public.submit_migration_plan(
  p_version text,
  p_filename text,
  p_checksum text,
  p_sql_preview text,
  p_expected_tables text[],
  p_destructive_statements text[],
  p_drift_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  insert into public.db_migration_plans (
    version, filename, checksum_sha256, sql_preview, expected_tables,
    destructive_statements, has_destructive_sql, schema_drift_notes,
    status, requested_by
  ) values (
    p_version, p_filename, p_checksum, left(p_sql_preview, 10000),
    coalesce(p_expected_tables, '{}'),
    coalesce(p_destructive_statements, '{}'),
    coalesce(array_length(p_destructive_statements, 1), 0) > 0,
    p_drift_notes,
    'pending_approval',
    auth.uid()
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'plan_id', v_id);
end;
$$;

create or replace function public.decide_migration_plan(
  p_plan_id uuid,
  p_decision text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan public.db_migration_plans%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin required to approve migration plans.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_plan from public.db_migration_plans where id = p_plan_id for update;
  if not found or v_plan.status <> 'pending_approval' then
    return jsonb_build_object('ok', false, 'message', 'Migration plan is not pending approval.');
  end if;

  if p_decision = 'approved' and v_plan.requested_by = auth.uid() then
    return jsonb_build_object('ok', false, 'message', 'Self-approval of migration plans is prohibited.');
  end if;

  update public.db_migration_plans
  set status = p_decision,
      approved_by = auth.uid(),
      approved_at = now()
  where id = p_plan_id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'migration_plan.' || p_decision,
    'db_migration_plans',
    p_plan_id::text,
    'success',
    jsonb_build_object('version', v_plan.version, 'has_destructive_sql', v_plan.has_destructive_sql)
  );

  return jsonb_build_object('ok', true, 'status', p_decision);
end;
$$;

-- 6. Upgrade run_approved_execution() with Real Academic & Attendance Automation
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
  v_rec public.attendance_records%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Administrator access required.';
  end if;

  select * into v_exec from public.automation_executions where id = p_execution_id for update;
  if not found or v_exec.status <> 'approved' then
    return jsonb_build_object('ok', false, 'message', 'Execution must be in approved state.');
  end if;

  select * into v_wf from public.automation_workflows where id = v_exec.workflow_id;

  update public.automation_executions
  set status = 'executing', started_at = now(), attempt_count = attempt_count + 1
  where id = p_execution_id;

  if v_wf.key = 'db_schema_health_check' then
    v_result := public.get_database_health_report();

  elsif v_wf.key = 'content_archive_expired_notices' then
    update public.notices set is_archived = true
    where expires_at is not null and expires_at < now() and is_archived = false;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('archived_notices', v_count);

  elsif v_wf.key = 'user_master_reconcile' then
    update public.registration_requests rr
    set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(),
        verification_notes = 'Matched authorized student master record'
    from public.students s
    where rr.status = 'pending'
      and rr.role = 'student'
      and upper(s.enrollment_number) = upper(rr.identifier)
      and lower(s.institutional_email) = lower(rr.email)
      and s.is_master_authorized = true;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('reconciled_students', v_count);

  elsif v_wf.key = 'academic_student_subject_alloc' then
    insert into public.student_subjects (student_id, subject_id, academic_session_id)
    select st.id, sub.id, (v_exec.payload->>'academic_session_id')::uuid
    from public.students st
    join public.subjects sub on sub.branch_id = st.branch_id and sub.semester_id = st.semester_id
    where st.branch_id = (v_exec.payload->>'branch_id')::uuid
      and st.semester_id = (v_exec.payload->>'semester_id')::uuid
      and sub.is_archived = false
    on conflict do nothing;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('allocated_student_subjects', v_count);

  elsif v_wf.key = 'academic_faculty_subject_alloc' then
    insert into public.faculty_subjects (faculty_id, subject_id, academic_session_id, section)
    select f.id, (v_exec.payload->>'subject_id')::uuid, (v_exec.payload->>'academic_session_id')::uuid,
           coalesce(v_exec.payload->>'section', 'A')
    from public.faculty f
    where f.id = (v_exec.payload->>'faculty_id')::uuid
      and f.approval_status = 'approved'
    on conflict do nothing;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('allocated_faculty_subjects', v_count);

  elsif v_wf.key = 'attendance_low_alert_scan' then
    insert into public.notifications (user_id, title, message, type, link)
    select
      st.user_id,
      'Low Attendance Alert (< 75%)',
      'Your recorded attendance in ' || sub.code || ' is below 75%. Please review your attendance tracker.',
      'attendance',
      '/student/attendance'
    from (
      select ar.student_id, ats.subject_id,
             round(avg(case when ar.status in ('present', 'late') then 100.0 else 0.0 end), 1) as pct
      from public.attendance_records ar
      join public.attendance_sessions ats on ats.id = ar.session_id
      group by ar.student_id, ats.subject_id
    ) stats
    join public.students st on st.id = stats.student_id
    join public.subjects sub on sub.id = stats.subject_id
    where stats.pct < 75 and st.user_id is not null;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('low_attendance_alerts_sent', v_count);

  elsif v_wf.key = 'attendance_authorized_correction' then
    -- Transaction-safe correction preserving original record in attendance_corrections
    select * into v_rec from public.attendance_records
    where id = (v_exec.payload->>'record_id')::uuid
    for update;

    if not found then
      raise exception 'Attendance record not found.';
    end if;

    insert into public.attendance_corrections (
      session_id, record_id, student_id, corrected_by, previous_status, new_status, reason
    ) values (
      v_rec.session_id,
      v_rec.id,
      v_rec.student_id,
      coalesce((select id from public.faculty limit 1), (select faculty_id from public.attendance_sessions where id = v_rec.session_id)),
      v_rec.status,
      (v_exec.payload->>'new_status')::public.attendance_status,
      coalesce(v_exec.payload->>'reason', 'Authorized admin attendance correction')
    );

    update public.attendance_records
    set status = (v_exec.payload->>'new_status')::public.attendance_status
    where id = v_rec.id;

    v_result := jsonb_build_object('corrected_record_id', v_rec.id, 'previous_status', v_rec.status, 'new_status', v_exec.payload->>'new_status');

  elsif v_wf.key = 'content_moderate_notes' then
    update public.study_materials
    set moderation_status = coalesce(v_exec.payload->>'moderation_status', 'approved')
    where id = (v_exec.payload->>'material_id')::uuid;
    get diagnostics v_count = row_count;
    v_result := jsonb_build_object('moderated_materials', v_count);

  elsif v_wf.key = 'content_schedule_notice' then
    insert into public.notices (title, summary, body, category, target_role, published_by, published_at, expires_at)
    values (
      v_exec.payload->>'title',
      left(coalesce(v_exec.payload->>'body', ''), 180),
      v_exec.payload->>'body',
      coalesce(v_exec.payload->>'category', 'Academic')::public.notice_category,
      coalesce(v_exec.payload->>'target_role', 'all'),
      auth.uid(),
      coalesce((v_exec.payload->>'published_at')::timestamptz, now()),
      (v_exec.payload->>'expires_at')::timestamptz
    );
    v_result := jsonb_build_object('notice_scheduled', true);

  else
    v_result := jsonb_build_object('executed_workflow', v_wf.key, 'payload', v_exec.payload);
  end if;

  update public.automation_executions
  set status = 'completed', result = v_result, finished_at = now()
  where id = p_execution_id;

  insert into public.automation_execution_logs (execution_id, level, message, metadata)
  values (p_execution_id, 'info', 'Workflow completed successfully.', v_result);

  return jsonb_build_object('ok', true, 'status', 'completed', 'result', v_result);
exception when others then
  update public.automation_executions
  set status = 'failed', error_message = sqlerrm, finished_at = now()
  where id = p_execution_id;

  insert into public.automation_execution_logs (execution_id, level, message)
  values (p_execution_id, 'error', sqlerrm);

  return jsonb_build_object('ok', false, 'status', 'failed', 'message', sqlerrm);
end;
$$;

grant execute on function public.submit_migration_plan(text, text, text, text, text[], text[], text) to authenticated;
grant execute on function public.decide_migration_plan(uuid, text) to authenticated;
