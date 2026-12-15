-- ============================================================================
-- BIST CAMPUS CONNECT — FORWARD-ONLY SECURITY PATCH (MFA & ATTENDANCE)
-- ============================================================================

-- 1. Genuine Supabase AAL2 MFA verification helper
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

grant execute on function public.has_verified_aal2_mfa() to authenticated;

-- 2. Update complete_admin_invitation() to require genuine AAL2 MFA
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

-- 3. Update record_admin_login() to reflect genuine AAL2 MFA only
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

-- 4. Clear any falsely marked mfa_verified=true where user has no verified MFA factor
update public.admin_profiles ap
set mfa_verified = false
where ap.mfa_verified = true
  and not exists (
    select 1 from auth.mfa_factors mf
    where mf.user_id = ap.user_id
      and mf.status = 'verified'
  );

-- 5. Restore attendance session ownership validation in attendance_corrections_faculty_insert
drop policy if exists "attendance_corrections_faculty_insert" on public.attendance_corrections;
create policy "attendance_corrections_faculty_insert" on public.attendance_corrections
  for insert with check (
    public.is_admin()
    or (
      public.is_feature_enabled('attendance_corrections')
      and public.is_approved_faculty()
      and corrected_by = public.current_faculty_id()
      and exists (
        select 1 from public.attendance_sessions s
        where s.id = attendance_corrections.session_id
          and s.faculty_id = public.current_faculty_id()
      )
    )
  );
