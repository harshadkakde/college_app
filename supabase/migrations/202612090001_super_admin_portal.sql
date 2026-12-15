-- ============================================================================
-- BIST CAMPUS CONNECT — SUPER ADMIN PORTAL SCHEMA & BACKEND ENFORCEMENT
-- ============================================================================

-- 1. Registration Requests Queue (Pending / Approved / Rejected / Verification Failures)
create table if not exists public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  role public.user_role not null check (role in ('student', 'faculty')),
  identifier text not null,
  email text not null,
  full_name text not null,
  branch_code text,
  semester_number smallint,
  department_name text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'verification_failed', 'needs_info')),
  verification_notes text,
  rejection_reason text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_registration_requests_status
  on public.registration_requests(status, role, created_at desc);

create trigger trg_registration_requests_updated_at
  before update on public.registration_requests
  for each row execute function public.set_updated_at();

-- 2. System Settings (Singleton global configuration)
create table if not exists public.system_settings (
  id text primary key default 'global' check (id = 'global'),
  maintenance_mode boolean not null default false,
  announcement_banner text not null default '',
  current_academic_session_id uuid references public.academic_sessions(id) on delete set null,
  current_semester_number smallint not null default 5 check (current_semester_number between 1 and 8),
  updated_by uuid references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.system_settings (id, maintenance_mode, announcement_banner, current_semester_number)
values ('global', false, '', 5)
on conflict (id) do nothing;

-- 3. Feature Flags (Server-enforced global feature toggles)
create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default true,
  description text not null,
  updated_by uuid references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.feature_flags (key, enabled, description) values
  ('student_registration', true, 'Allow new student self-registrations'),
  ('faculty_registration', true, 'Allow new faculty registration requests'),
  ('notice_publishing', true, 'Allow faculty to publish notices'),
  ('notes_upload', true, 'Allow faculty to upload study materials'),
  ('attendance_corrections', true, 'Allow authorized attendance corrections'),
  ('notifications_enabled', true, 'Enable automated and broadcast notifications'),
  ('notes_moderation', false, 'Require admin moderation before uploaded notes are visible')
on conflict (key) do nothing;

-- Helper function to check feature flags server-side inside RLS
create or replace function public.is_feature_enabled(p_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select enabled from public.feature_flags where key = p_key), true);
$$;

-- 4. Add moderation_status & archive flag to study_materials, notices, subjects
alter table public.study_materials
  add column if not exists moderation_status text not null default 'approved'
  check (moderation_status in ('approved', 'pending', 'rejected'));

alter table public.notices
  add column if not exists is_archived boolean not null default false,
  add column if not exists branch_id uuid references public.branches(id) on delete set null,
  add column if not exists semester_id uuid references public.semesters(id) on delete set null;

alter table public.subjects
  add column if not exists is_archived boolean not null default false;

-- 5. RLS for new tables
alter table public.registration_requests enable row level security;
alter table public.system_settings enable row level security;
alter table public.feature_flags enable row level security;

create policy "registration_requests_admin" on public.registration_requests
  for all using (public.is_admin()) with check (public.is_admin());

create policy "system_settings_read_auth" on public.system_settings
  for select using (true);
create policy "system_settings_super_admin_write" on public.system_settings
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "feature_flags_read_all" on public.feature_flags
  for select using (true);
create policy "feature_flags_super_admin_write" on public.feature_flags
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- 6. Backend enforcement of Feature Flags in Faculty RLS policies
drop policy if exists "study_materials_faculty_insert" on public.study_materials;
create policy "study_materials_faculty_insert" on public.study_materials
  for insert with check (
    public.is_admin()
    or (
      public.is_feature_enabled('notes_upload')
      and public.is_approved_faculty()
      and uploaded_by = public.current_faculty_id()
      and public.faculty_teaches_subject(subject_id)
    )
  );

drop policy if exists "notices_faculty_admin_insert" on public.notices;
create policy "notices_faculty_admin_insert" on public.notices
  for insert with check (
    public.is_admin()
    or (
      public.is_feature_enabled('notice_publishing')
      and public.is_approved_faculty()
      and published_by = auth.uid()
    )
  );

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

-- 7. Server-side RPC to resolve Admin ID or Email for login
create or replace function public.resolve_admin_login_email(p_identifier text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select verified_email into v_email
  from public.admin_profiles
  where account_status = 'active'
    and (
      lower(verified_email) = lower(trim(p_identifier))
      or upper(admin_code) = upper(trim(p_identifier))
    )
  limit 1;

  return v_email;
end;
$$;

-- 8. Server-side RPC for targeted admin broadcast notifications
create or replace function public.admin_send_broadcast_notification(
  p_title text,
  p_message text,
  p_target_role text,
  p_department_id uuid default null,
  p_branch_id uuid default null,
  p_semester_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Admin access required.';
  end if;

  if p_target_role in ('all', 'student') then
    insert into public.notifications (user_id, title, message, type, link)
    select s.user_id, p_title, p_message, 'admin_broadcast', '/student/notices'
    from public.students s
    join public.branches b on b.id = s.branch_id
    where s.user_id is not null
      and (p_department_id is null or b.department_id = p_department_id)
      and (p_branch_id is null or s.branch_id = p_branch_id)
      and (p_semester_id is null or s.semester_id = p_semester_id);
    get diagnostics v_count = row_count;
  end if;

  if p_target_role in ('all', 'faculty') then
    insert into public.notifications (user_id, title, message, type, link)
    select f.user_id, p_title, p_message, 'admin_broadcast', '/faculty/notices'
    from public.faculty f
    where f.user_id is not null
      and f.approval_status = 'approved'
      and (p_department_id is null or f.department_id = p_department_id);
  end if;

  insert into public.admin_activity_logs (admin_id, actor_email, action, target_type, status, details)
  values (
    (select id from public.admin_profiles where user_id = auth.uid() limit 1),
    (select email from public.users where id = auth.uid()),
    'admin.notification_broadcast',
    'notifications',
    'success',
    jsonb_build_object('title', p_title, 'target_role', p_target_role)
  );

  return v_count;
end;
$$;

grant execute on function public.resolve_admin_login_email(text) to anon, authenticated;
grant execute on function public.admin_send_broadcast_notification(text, text, text, uuid, uuid, uuid) to authenticated;
