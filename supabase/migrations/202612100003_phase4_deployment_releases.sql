-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 4: MANUAL DEPLOYMENT RELEASE REGISTRY
-- ============================================================================

create table if not exists public.deployment_releases (
  id uuid primary key default gen_random_uuid(),
  commit_sha text not null check (commit_sha ~ '^[0-9a-fA-F]{7,40}$'),
  commit_message text not null check (char_length(trim(commit_message)) >= 3),
  target_app text not null default 'both' check (target_app in ('both', 'campus-app', 'admin-portal')),
  changed_files text[] not null default '{}',
  migration_files text[] not null default '{}',
  ci_status text not null default 'pending' check (ci_status in ('pending', 'passed', 'failed')),
  test_summary text,
  release_notes text not null check (char_length(trim(release_notes)) >= 10),
  approval_status text not null default 'pending_approval'
    check (approval_status in ('pending_approval', 'approved', 'rejected')),
  deployment_status text not null default 'queued'
    check (deployment_status in ('queued', 'deploying', 'succeeded', 'failed', 'rolled_back')),
  deployment_url text,
  health_check_result jsonb,
  requested_by uuid references public.users(id) on delete set null,
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  deployed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_deployment_releases_created
  on public.deployment_releases(created_at desc);

create unique index if not exists uq_deployment_releases_pending
  on public.deployment_releases (lower(commit_sha), target_app)
  where approval_status = 'pending_approval';

alter table public.deployment_releases enable row level security;

-- Strictly Admin-only; Students and Faculty are blocked by RLS
create policy "deployment_releases_admin_read" on public.deployment_releases
  for select using (public.is_admin());

create or replace function public.request_deployment_release(
  p_commit_sha text,
  p_commit_message text,
  p_target_app text,
  p_changed_files text[],
  p_migration_files text[],
  p_ci_status text,
  p_test_summary text,
  p_release_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_existing_id uuid;
  v_sha text := trim(coalesce(p_commit_sha, ''));
  v_msg text := trim(coalesce(p_commit_message, ''));
  v_notes text := trim(coalesce(p_release_notes, ''));
  v_ci text := lower(trim(coalesce(p_ci_status, 'pending')));
  v_summary text := trim(coalesce(p_test_summary, ''));
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Only administrators may request releases.';
  end if;

  if v_sha !~ '^[0-9a-fA-F]{7,40}$' then
    raise exception 'Invalid commit SHA: must be 7 to 40 hexadecimal characters.';
  end if;

  if p_target_app not in ('both', 'campus-app', 'admin-portal') then
    raise exception 'Invalid target_app: must be both, campus-app, or admin-portal.';
  end if;

  if v_ci not in ('pending', 'passed', 'failed') then
    raise exception 'Invalid ci_status: must be pending, passed, or failed.';
  end if;

  if v_ci = 'passed' and char_length(v_summary) < 5 then
    raise exception 'Verified CI/test summary is required when ci_status is passed.';
  end if;

  if char_length(v_msg) < 3 then
    raise exception 'Commit message must be at least 3 characters.';
  end if;

  if char_length(v_notes) < 10 then
    raise exception 'Release notes must be at least 10 characters.';
  end if;

  select id into v_existing_id
  from public.deployment_releases
  where lower(commit_sha) = lower(v_sha)
    and target_app = p_target_app
    and approval_status = 'pending_approval'
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'duplicate', true,
      'existing_release_id', v_existing_id,
      'message', 'A pending release request already exists for this commit and target app.'
    );
  end if;

  begin
    insert into public.deployment_releases (
      commit_sha, commit_message, target_app, changed_files, migration_files,
      ci_status, test_summary, release_notes, approval_status, deployment_status, requested_by
    ) values (
      lower(v_sha), v_msg, p_target_app,
      coalesce(p_changed_files, '{}'), coalesce(p_migration_files, '{}'),
      v_ci, nullif(v_summary, ''), v_notes,
      'pending_approval', 'queued', auth.uid()
    )
    returning id into v_id;
  exception
    when unique_violation then
      select id into v_existing_id
      from public.deployment_releases
      where lower(commit_sha) = lower(v_sha)
        and target_app = p_target_app
        and approval_status = 'pending_approval'
      limit 1;

      return jsonb_build_object(
        'ok', false,
        'duplicate', true,
        'existing_release_id', v_existing_id,
        'message', 'A pending release request already exists for this commit and target app.'
      );
  end;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'deployment.requested',
    'deployment_releases',
    v_id::text,
    'success',
    jsonb_build_object('commit_sha', lower(v_sha), 'target_app', p_target_app, 'ci_status', v_ci)
  );

  return jsonb_build_object('ok', true, 'release_id', v_id);
end;
$$;

create or replace function public.decide_deployment_release(
  p_release_id uuid,
  p_decision text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rel public.deployment_releases%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin approval required for production releases.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_rel from public.deployment_releases where id = p_release_id for update;
  if not found or v_rel.approval_status <> 'pending_approval' then
    return jsonb_build_object('ok', false, 'message', 'Release is not pending approval.');
  end if;

  if p_decision = 'approved' and v_rel.requested_by = auth.uid() then
    return jsonb_build_object('ok', false, 'message', 'Self-approval of production deployments is prohibited.');
  end if;

  if p_decision = 'approved' and v_rel.ci_status <> 'passed' then
    return jsonb_build_object('ok', false, 'message', 'Cannot approve a release until CI status is passed.');
  end if;

  update public.deployment_releases
  set approval_status = p_decision,
      approved_by = auth.uid(),
      approved_at = now()
  where id = p_release_id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'deployment.' || p_decision,
    'deployment_releases',
    p_release_id::text,
    'success',
    jsonb_build_object('commit_sha', v_rel.commit_sha)
  );

  return jsonb_build_object('ok', true, 'approval_status', p_decision);
end;
$$;

create or replace function public.record_deployment_outcome(
  p_release_id uuid,
  p_deployment_status text,
  p_deployment_url text,
  p_health_check_result jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rel public.deployment_releases%rowtype;
  v_url text := nullif(trim(coalesce(p_deployment_url, '')), '');
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Only Super Admin may record deployment outcomes.';
  end if;

  if p_deployment_status not in ('deploying', 'succeeded', 'failed', 'rolled_back') then
    raise exception 'Invalid deployment_status.';
  end if;

  if v_url is not null and v_url !~ '^https://' then
    raise exception 'Invalid deployment_url: must use https://.';
  end if;

  select * into v_rel from public.deployment_releases where id = p_release_id for update;
  if not found then
    raise exception 'Deployment release not found.';
  end if;

  if v_rel.approval_status <> 'approved' then
    raise exception 'Unauthorized: Cannot record deployment outcome for an unapproved release.';
  end if;

  update public.deployment_releases
  set deployment_status = p_deployment_status,
      deployment_url = coalesce(v_url, deployment_url),
      health_check_result = coalesce(p_health_check_result, health_check_result),
      deployed_at = case
        when p_deployment_status in ('succeeded', 'failed', 'rolled_back') then now()
        else deployed_at
      end
  where id = p_release_id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'deployment.outcome.' || p_deployment_status,
    'deployment_releases',
    p_release_id::text,
    case when p_deployment_status = 'failed' then 'failed' else 'success' end,
    jsonb_build_object(
      'commit_sha', v_rel.commit_sha,
      'deployment_status', p_deployment_status,
      'deployment_url', v_url,
      'health_check_result', p_health_check_result
    )
  );

  return jsonb_build_object('ok', true, 'deployment_status', p_deployment_status);
end;
$$;

grant execute on function public.request_deployment_release(text, text, text, text[], text[], text, text, text) to authenticated;
grant execute on function public.decide_deployment_release(uuid, text) to authenticated;
grant execute on function public.record_deployment_outcome(uuid, text, text, jsonb) to authenticated;
