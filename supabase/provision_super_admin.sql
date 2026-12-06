-- ============================================================================
-- BIST CAMPUS CONNECT — PROVISION INITIAL SUPER ADMIN (RUN IN SUPABASE SQL EDITOR)
-- Prerequisite: First create the user in Supabase Auth -> Users (Auto Confirm = ON)
-- Replace 'your-email@bistbhopal.ac.in' with your actual verified email address.
-- ============================================================================

do $$
declare
  v_email text := lower(trim('harshadkakde66@gmail.com'));
  v_uid uuid;
begin
  select id into v_uid from auth.users where lower(email) = v_email limit 1;

  if v_uid is null then
    raise exception 'User % not found in auth.users. Create the user in Supabase Auth -> Users first.', v_email;
  end if;

  insert into public.users (id, email, full_name, role, account_status, email_verified_at)
  values (v_uid, v_email, 'Super Administrator', 'admin', 'active', now())
  on conflict (id) do update
    set role = 'admin',
        account_status = 'active',
        email_verified_at = coalesce(public.users.email_verified_at, now());

  insert into public.admin_profiles (
    user_id, admin_code, verified_email, full_name, is_super_admin, account_status, mfa_verified
  ) values (
    v_uid, 'SUP-001', v_email, 'Super Administrator', true, 'active', true
  )
  on conflict (user_id) do update
    set is_super_admin = true,
        account_status = 'active',
        mfa_verified = true;
end $$;
