-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 2: AUTH WORKFLOWS, VERIFICATION & AUDIT RPCs
-- ============================================================================

-- 1. Verify student enrollment number against authorized master record
create or replace function public.verify_student_master_record(
  p_enrollment_number text,
  p_institutional_email text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students%rowtype;
begin
  select * into v_student
  from public.students
  where upper(enrollment_number) = upper(trim(p_enrollment_number))
  limit 1;

  if not found then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'Enrollment number not found in BIST authorized student master records.'
    );
  end if;

  if not v_student.is_master_authorized then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'This enrollment record is currently inactive. Contact BIST Academic Office.'
    );
  end if;

  if v_student.user_id is not null then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'An account is already registered for this enrollment number.'
    );
  end if;

  if lower(v_student.institutional_email) <> lower(trim(p_institutional_email)) then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'Institutional email does not match the authorized student master record.'
    );
  end if;

  return jsonb_build_object(
    'eligible', true,
    'full_name', v_student.full_name,
    'enrollment_number', v_student.enrollment_number
  );
end;
$$;

-- 2. Resolve institutional login email from Enrollment Number or Faculty ID
create or replace function public.resolve_login_email(
  p_identifier text,
  p_role public.user_role
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if p_role = 'student' then
    select s.institutional_email into v_email
    from public.students s
    where upper(s.enrollment_number) = upper(trim(p_identifier))
      and s.user_id is not null
    limit 1;
  elsif p_role = 'faculty' then
    select f.institutional_email into v_email
    from public.faculty f
    where upper(f.faculty_id) = upper(trim(p_identifier))
      and f.user_id is not null
    limit 1;
  end if;

  return v_email;
end;
$$;

-- 3. Trigger: Create public.users (and pending faculty) when auth.users is created
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
  v_full_name text;
  v_faculty_id text;
  v_dept_id uuid;
begin
  v_role := coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'student');
  v_full_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  -- Never allow self-registration as admin
  if v_role = 'admin' then
    v_role := 'student';
  end if;

  insert into public.users (id, email, full_name, role, phone, account_status)
  values (
    new.id,
    new.email,
    v_full_name,
    v_role,
    new.raw_user_meta_data->>'phone',
    case when v_role = 'faculty' then 'pending_approval'::public.account_status
         else 'pending_verification'::public.account_status
    end
  )
  on conflict (id) do nothing;

  if v_role = 'faculty' then
    v_faculty_id := upper(trim(coalesce(new.raw_user_meta_data->>'faculty_id', '')));
    select id into v_dept_id
    from public.departments
    where name = new.raw_user_meta_data->>'department'
    limit 1;

    if v_dept_id is null then
      select id into v_dept_id from public.departments limit 1;
    end if;

    if v_faculty_id <> '' and v_dept_id is not null then
      insert into public.faculty (
        user_id, faculty_id, institutional_email, full_name,
        department_id, designation, phone, approval_status
      ) values (
        new.id,
        v_faculty_id,
        new.email,
        v_full_name,
        v_dept_id,
        coalesce(new.raw_user_meta_data->>'designation', 'Assistant Professor'),
        new.raw_user_meta_data->>'phone',
        'pending'
      )
      on conflict (faculty_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 4. Activate verified student account after Email OTP verification
create or replace function public.activate_verified_student(p_enrollment_number text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_auth_email text;
  v_confirmed timestamptz;
  v_student public.students%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'Authentication required.');
  end if;

  select email, email_confirmed_at into v_auth_email, v_confirmed
  from auth.users
  where id = v_uid;

  if v_confirmed is null then
    return jsonb_build_object('ok', false, 'reason', 'Email OTP verification is still pending.');
  end if;

  select * into v_student
  from public.students
  where upper(enrollment_number) = upper(trim(p_enrollment_number))
    and lower(institutional_email) = lower(v_auth_email)
    and is_master_authorized = true
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'No matching authorized master record found.');
  end if;

  if v_student.user_id is not null and v_student.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'reason', 'Enrollment number already bound to another account.');
  end if;

  update public.students
  set user_id = v_uid,
      registered_at = coalesce(registered_at, now())
  where id = v_student.id;

  update public.users
  set account_status = 'active',
      email_verified_at = v_confirmed
  where id = v_uid;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'student.account_activated', 'students', v_student.id::text,
          jsonb_build_object('enrollment_number', v_student.enrollment_number));

  return jsonb_build_object('ok', true, 'student_id', v_student.id);
end;
$$;

-- 5. Admin-only faculty approval RPC
create or replace function public.admin_review_faculty(
  p_faculty_uuid uuid,
  p_decision public.faculty_approval_status
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_faculty public.faculty%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Admin privileges required.';
  end if;

  update public.faculty
  set approval_status = p_decision,
      approved_by = auth.uid(),
      approved_at = now()
  where id = p_faculty_uuid
  returning * into v_faculty;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'Faculty record not found.');
  end if;

  if v_faculty.user_id is not null then
    update public.users
    set account_status = case
      when p_decision = 'approved' then 'active'::public.account_status
      else 'suspended'::public.account_status
    end
    where id = v_faculty.user_id;
  end if;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'faculty.approval_' || p_decision::text, 'faculty', p_faculty_uuid::text,
          jsonb_build_object('faculty_id', v_faculty.faculty_id));

  return jsonb_build_object('ok', true, 'approval_status', p_decision);
end;
$$;

-- 6. Audit Log helper RPC
create or replace function public.log_audit_event(
  p_action text,
  p_entity_type text,
  p_entity_id text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

grant execute on function public.verify_student_master_record(text, text) to anon, authenticated;
grant execute on function public.resolve_login_email(text, public.user_role) to anon, authenticated;
grant execute on function public.activate_verified_student(text) to authenticated;
grant execute on function public.admin_review_faculty(uuid, public.faculty_approval_status) to authenticated;
grant execute on function public.log_audit_event(text, text, text, jsonb) to authenticated;
