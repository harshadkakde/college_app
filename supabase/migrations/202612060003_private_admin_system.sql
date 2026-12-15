-- ============================================================================
-- BIST CAMPUS CONNECT — PRIVATE & INVITATION-ONLY ADMIN SYSTEM
-- ============================================================================

-- 1. admin_profiles
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  admin_code text not null unique,
  verified_email text not null unique,
  full_name text not null,
  is_super_admin boolean not null default false,
  account_status text not null default 'active' check (account_status in ('active', 'deactivated')),
  mfa_verified boolean not null default false,
  created_by uuid references public.users(id) on delete set null,
  last_login_at timestamptz,
  last_login_ip inet,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_profiles_user on public.admin_profiles(user_id);
create index if not exists idx_admin_profiles_status on public.admin_profiles(account_status);

create trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

-- 2. admin_invitations (stores ONLY SHA-256 token_hash; never plaintext keys)
create table if not exists public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  invited_email text not null,
  token_hash text not null unique,
  assigned_permissions text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'used', 'revoked', 'expired')),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  used_at timestamptz,
  created_by_super_admin_id uuid not null references public.admin_profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_invitations_email on public.admin_invitations(lower(invited_email));
create index if not exists idx_admin_invitations_status on public.admin_invitations(status, expires_at);

-- 3. admin_permissions
create table if not exists public.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_profiles(id) on delete cascade,
  permission_key text not null,
  granted_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (admin_id, permission_key)
);

create index if not exists idx_admin_permissions_admin on public.admin_permissions(admin_id);

-- 4. admin_activity_logs
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_profiles(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text,
  target_id text,
  status text not null default 'success' check (status in ('success', 'rejected', 'failed')),
  details jsonb not null default '{}'::jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_activity_logs_created on public.admin_activity_logs(created_at desc);
create index if not exists idx_admin_activity_logs_action on public.admin_activity_logs(action, created_at desc);

-- ============================================================================
-- SERVER-SIDE AUTHORIZATION HELPERS
-- ============================================================================

-- Harden existing is_admin() so deactivated admin_profiles are immediately blocked
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    join public.admin_profiles ap on ap.user_id = u.id
    where u.id = auth.uid()
      and u.role = 'admin'
      and u.account_status = 'active'
      and ap.account_status = 'active'
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    join public.admin_profiles ap on ap.user_id = u.id
    where u.id = auth.uid()
      and u.role = 'admin'
      and u.account_status = 'active'
      and ap.account_status = 'active'
      and ap.is_super_admin = true
  );
$$;

create or replace function public.has_verified_aal2_mfa()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(auth.jwt()->>'aal', '') = 'aal2'
    and exists (
      select 1
      from auth.mfa_factors mf
      where mf.user_id = auth.uid()
        and mf.status = 'verified'
    );
$$;

create or replace function public.admin_has_permission(p_permission_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or exists (
      select 1
      from public.admin_profiles ap
      join public.users u on u.id = ap.user_id
      join public.admin_permissions perm on perm.admin_id = ap.id
      where ap.user_id = auth.uid()
        and u.role = 'admin'
        and u.account_status = 'active'
        and ap.account_status = 'active'
        and perm.permission_key = p_permission_key
    );
$$;

-- ============================================================================
-- STRICT RLS POLICIES ON ADMIN TABLES
-- ============================================================================

alter table public.admin_profiles enable row level security;
alter table public.admin_invitations enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.admin_activity_logs enable row level security;

-- admin_profiles: admin can read own profile; Super Admin can read/manage all
create policy "admin_profiles_select" on public.admin_profiles
  for select using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

create policy "admin_profiles_super_admin_write" on public.admin_profiles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- admin_invitations: Super Admin ONLY
create policy "admin_invitations_super_admin_only" on public.admin_invitations
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- admin_permissions: admin can read own permissions; Super Admin can manage all
create policy "admin_permissions_select" on public.admin_permissions
  for select using (
    public.is_super_admin()
    or exists (
      select 1 from public.admin_profiles ap
      where ap.id = admin_permissions.admin_id and ap.user_id = auth.uid()
    )
  );

create policy "admin_permissions_super_admin_write" on public.admin_permissions
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- admin_activity_logs: Super Admin or admins with view_audit_logs permission
create policy "admin_activity_logs_select" on public.admin_activity_logs
  for select using (
    public.is_super_admin()
    or public.admin_has_permission('view_audit_logs')
  );

-- ============================================================================
-- INVITATION & SUPER ADMIN RPC WORKFLOWS
-- ============================================================================

-- 1. Super Admin creates a hashed, expiring, one-time invitation
create or replace function public.create_admin_invitation(
  p_invited_email text,
  p_token_hash text,
  p_permissions text[],
  p_expires_hours integer default 24
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_super_admin_id uuid;
  v_inv_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin privileges required.';
  end if;

  select id into v_super_admin_id
  from public.admin_profiles
  where user_id = auth.uid()
  limit 1;

  insert into public.admin_invitations (
    invited_email, token_hash, assigned_permissions, status, expires_at, created_by_super_admin_id
  ) values (
    lower(trim(p_invited_email)),
    p_token_hash,
    coalesce(p_permissions, '{}'),
    'pending',
    now() + make_interval(hours => greatest(1, least(coalesce(p_expires_hours, 24), 168))),
    v_super_admin_id
  )
  returning id into v_inv_id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status, details)
  values (
    v_super_admin_id,
    (select email from public.users where id = auth.uid()),
    'invitation.created',
    'admin_invitations',
    v_inv_id::text,
    'success',
    jsonb_build_object('invited_email', lower(trim(p_invited_email)), 'permissions', p_permissions)
  );

  return jsonb_build_object('ok', true, 'invitation_id', v_inv_id);
end;
$$;

-- 2. Super Admin revokes an invitation
create or replace function public.revoke_admin_invitation(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_super_admin_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin privileges required.';
  end if;

  select id into v_super_admin_id from public.admin_profiles where user_id = auth.uid() limit 1;

  update public.admin_invitations
  set status = 'revoked',
      revoked_at = now()
  where id = p_invitation_id
    and status = 'pending';

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Pending invitation not found.');
  end if;

  insert into public.admin_activity_logs (admin_id, action, target_type, target_id, status)
  values (v_super_admin_id, 'invitation.revoked', 'admin_invitations', p_invitation_id::text, 'success');

  return jsonb_build_object('ok', true);
end;
$$;

-- 3. Backend-only invitation verification (rate-limited, generic error message)
create or replace function public.verify_admin_invitation(
  p_invited_email text,
  p_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_failures integer;
  v_inv public.admin_invitations%rowtype;
  v_generic_error constant text := 'Invalid or expired invitation.';
begin
  -- Rate limit: max 5 failed attempts per 15 minutes for this email
  select count(*) into v_recent_failures
  from public.admin_activity_logs
  where action = 'invitation.failed_attempt'
    and lower(actor_email) = lower(trim(p_invited_email))
    and created_at > now() - interval '15 minutes';

  if v_recent_failures >= 5 then
    return jsonb_build_object('valid', false, 'message', 'Too many failed attempts. Please try again later.');
  end if;

  select * into v_inv
  from public.admin_invitations
  where lower(invited_email) = lower(trim(p_invited_email))
    and token_hash = p_token_hash
  limit 1;

  -- Mark expired if past deadline
  if found and v_inv.status = 'pending' and v_inv.expires_at <= now() then
    update public.admin_invitations set status = 'expired' where id = v_inv.id;
    v_inv.status := 'expired';
  end if;

  if not found or v_inv.status <> 'pending' or v_inv.expires_at <= now() then
    insert into public.admin_activity_logs (actor_email, action, target_type, status, details)
    values (
      lower(trim(p_invited_email)),
      'invitation.failed_attempt',
      'admin_invitations',
      'rejected',
      jsonb_build_object('reason', coalesce(v_inv.status, 'not_found'))
    );
    return jsonb_build_object('valid', false, 'message', v_generic_error);
  end if;

  return jsonb_build_object('valid', true);
end;
$$;

-- 4. Complete invitation after Email OTP verification & password creation
create or replace function public.complete_admin_invitation(
  p_invited_email text,
  p_token_hash text,
  p_full_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_auth_email text;
  v_confirmed timestamptz;
  v_inv public.admin_invitations%rowtype;
  v_admin_id uuid;
  v_perm text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', 'Authentication required.');
  end if;

  select email, email_confirmed_at into v_auth_email, v_confirmed
  from auth.users
  where id = v_uid;

  if v_confirmed is null or lower(v_auth_email) <> lower(trim(p_invited_email)) then
    return jsonb_build_object('ok', false, 'message', 'Verified email OTP is required.');
  end if;

  select * into v_inv
  from public.admin_invitations
  where lower(invited_email) = lower(trim(p_invited_email))
    and token_hash = p_token_hash
    and status = 'pending'
    and expires_at > now()
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Invalid or expired invitation.');
  end if;

  -- Promote user row to verified admin (only allowed via valid one-time invitation)
  update public.users
  set role = 'admin',
      full_name = trim(p_full_name),
      account_status = 'active',
      email_verified_at = v_confirmed
  where id = v_uid;

  insert into public.admin_profiles (
    user_id, admin_code, verified_email, full_name, is_super_admin, account_status, mfa_verified, created_by
  ) values (
    v_uid,
    'ADM-' || upper(substr(replace(v_uid::text, '-', ''), 1, 8)),
    lower(v_auth_email),
    trim(p_full_name),
    false,
    'active',
    public.has_verified_aal2_mfa(),
    (select user_id from public.admin_profiles where id = v_inv.created_by_super_admin_id)
  )
  returning id into v_admin_id;

  foreach v_perm in array v_inv.assigned_permissions loop
    insert into public.admin_permissions (admin_id, permission_key, granted_by)
    values (v_admin_id, v_perm, v_inv.created_by_super_admin_id)
    on conflict (admin_id, permission_key) do nothing;
  end loop;

  update public.admin_invitations
  set status = 'used',
      used_at = now()
  where id = v_inv.id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status)
  values (v_admin_id, lower(v_auth_email), 'invitation.completed', 'admin_profiles', v_admin_id::text, 'success');

  return jsonb_build_object('ok', true, 'admin_id', v_admin_id);
end;
$$;

-- 5. Super Admin: Update admin permissions, deactivate/activate, revoke sessions
create or replace function public.super_admin_update_permissions(
  p_admin_id uuid,
  p_permissions text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_super_id uuid;
  v_perm text;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin privileges required.';
  end if;

  select id into v_super_id from public.admin_profiles where user_id = auth.uid() limit 1;

  delete from public.admin_permissions where admin_id = p_admin_id;
  foreach v_perm in array coalesce(p_permissions, '{}') loop
    insert into public.admin_permissions (admin_id, permission_key, granted_by)
    values (p_admin_id, v_perm, v_super_id)
    on conflict do nothing;
  end loop;

  insert into public.admin_activity_logs (admin_id, action, target_type, target_id, status, details)
  values (v_super_id, 'admin.permissions_updated', 'admin_profiles', p_admin_id::text, 'success',
          jsonb_build_object('permissions', p_permissions));

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.super_admin_set_admin_status(
  p_admin_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_super_id uuid;
  v_target_user_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin privileges required.';
  end if;

  if p_status not in ('active', 'deactivated') then
    raise exception 'Invalid status.';
  end if;

  select id into v_super_id from public.admin_profiles where user_id = auth.uid() limit 1;

  update public.admin_profiles
  set account_status = p_status
  where id = p_admin_id
    and is_super_admin = false
  returning user_id into v_target_user_id;

  if v_target_user_id is null then
    return jsonb_build_object('ok', false, 'message', 'Target administrator not found or protected.');
  end if;

  update public.users
  set account_status = case when p_status = 'active' then 'active'::public.account_status else 'suspended'::public.account_status end
  where id = v_target_user_id;

  insert into public.admin_activity_logs (admin_id, action, target_type, target_id, status, details)
  values (v_super_id, 'admin.status_' || p_status, 'admin_profiles', p_admin_id::text, 'success', '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.super_admin_revoke_sessions(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_super_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super Admin privileges required.';
  end if;

  select id into v_super_id from public.admin_profiles where user_id = auth.uid() limit 1;

  delete from auth.sessions where user_id = p_target_user_id;

  insert into public.admin_activity_logs (admin_id, action, target_type, target_id, status)
  values (v_super_id, 'admin.sessions_revoked', 'users', p_target_user_id::text, 'success');

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.record_admin_login()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
  v_email text;
begin
  if not public.is_admin() then
    return;
  end if;

  select id, verified_email into v_admin_id, v_email
  from public.admin_profiles
  where user_id = auth.uid()
  limit 1;

  update public.admin_profiles
  set last_login_at = now(),
      mfa_verified = public.has_verified_aal2_mfa()
  where id = v_admin_id;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, target_id, status)
  values (v_admin_id, v_email, 'admin.login', 'admin_profiles', v_admin_id::text, 'success');
end;
$$;

grant execute on function public.create_admin_invitation(text, text, text[], integer) to authenticated;
grant execute on function public.revoke_admin_invitation(uuid) to authenticated;
grant execute on function public.verify_admin_invitation(text, text) to anon, authenticated;
grant execute on function public.complete_admin_invitation(text, text, text) to authenticated;
grant execute on function public.super_admin_update_permissions(uuid, text[]) to authenticated;
grant execute on function public.super_admin_set_admin_status(uuid, text) to authenticated;
grant execute on function public.super_admin_revoke_sessions(uuid) to authenticated;
grant execute on function public.record_admin_login() to authenticated;
