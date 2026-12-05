-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 5: COMPLETE ECOSYSTEM INTEGRATION
-- ============================================================================

-- 1. Academic Calendar Events
create table if not exists public.academic_calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text not null check (event_type in ('exam', 'assignment', 'holiday', 'event', 'notice')),
  event_date date not null,
  end_date date,
  branch_id uuid references public.branches(id) on delete set null,
  semester_id uuid references public.semesters(id) on delete set null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_calendar_events_date on public.academic_calendar_events(event_date);

alter table public.academic_calendar_events enable row level security;

create policy "calendar_events_read_auth" on public.academic_calendar_events
  for select using (auth.role() = 'authenticated');

create policy "calendar_events_faculty_admin_write" on public.academic_calendar_events
  for all using (public.is_admin() or public.is_approved_faculty())
  with check (public.is_admin() or public.is_approved_faculty());

-- 2. Verified RGPV Academic Resources (source URL + last verified date required)
create table if not exists public.rgpv_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('syllabus', 'notice', 'exam_update', 'circular')),
  branch_code text,
  semester_number smallint,
  source_url text not null,
  last_verified_at date not null,
  verified_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rgpv_resources_category on public.rgpv_resources(category, last_verified_at desc);

alter table public.rgpv_resources enable row level security;

create policy "rgpv_resources_read_auth" on public.rgpv_resources
  for select using (auth.role() = 'authenticated');

create policy "rgpv_resources_admin_faculty_write" on public.rgpv_resources
  for all using (public.is_admin() or public.is_approved_faculty())
  with check (public.is_admin() or public.is_approved_faculty());

-- 3. Automatic Notification Triggers (Notes, Attendance, Notices, Assignments, Scholarships)

-- 3a. Notify enrolled students when new study materials are published
create or replace function public.trg_notify_new_material()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, type, link)
  select
    s.user_id,
    'New Study Material: ' || new.title,
    'Uploaded for your subject (' || new.unit_label || ').',
    'notes',
    '/student/notes'
  from public.student_subjects ss
  join public.students s on s.id = ss.student_id
  where ss.subject_id = new.subject_id
    and s.user_id is not null;
  return new;
end;
$$;

drop trigger if exists on_study_material_notify on public.study_materials;
create trigger on_study_material_notify
  after insert on public.study_materials
  for each row execute function public.trg_notify_new_material();

-- 3b. Notify student on attendance updates
create or replace function public.trg_notify_attendance_record()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_date date;
begin
  select user_id into v_user_id from public.students where id = new.student_id;
  select session_date into v_date from public.attendance_sessions where id = new.session_id;

  if v_user_id is not null then
    insert into public.notifications (user_id, title, message, type, link)
    values (
      v_user_id,
      'Attendance Recorded (' || coalesce(v_date::text, 'Today') || ')',
      'Status marked as: ' || replace(new.status::text, '_', ' '),
      'attendance',
      '/student/attendance'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_attendance_record_notify on public.attendance_records;
create trigger on_attendance_record_notify
  after insert on public.attendance_records
  for each row execute function public.trg_notify_attendance_record();

-- 3c. Notify students when a new assignment is published
create or replace function public.trg_notify_new_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, type, link)
  select
    s.user_id,
    'New Assignment: ' || new.title,
    'Due on ' || to_char(new.due_date, 'DD Mon YYYY'),
    'assignment',
    '/student/assignments'
  from public.student_subjects ss
  join public.students s on s.id = ss.student_id
  where ss.subject_id = new.subject_id
    and s.user_id is not null;
  return new;
end;
$$;

drop trigger if exists on_assignment_notify on public.assignments;
create trigger on_assignment_notify
  after insert on public.assignments
  for each row execute function public.trg_notify_new_assignment();

-- 3d. Notify targeted users when a notice is published
create or replace function public.trg_notify_new_notice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, type, link)
  select
    u.id,
    '[' || new.category::text || '] ' || new.title,
    left(new.summary, 140),
    'notice',
    case when u.role = 'faculty' then '/faculty/notices' else '/student/notices' end
  from public.users u
  where u.account_status = 'active'
    and (new.target_role = 'all' or u.role::text = new.target_role);
  return new;
end;
$$;

drop trigger if exists on_notice_notify on public.notices;
create trigger on_notice_notify
  after insert on public.notices
  for each row execute function public.trg_notify_new_notice();

-- 3e. Notify student on scholarship updates
create or replace function public.trg_notify_scholarship()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.students where id = new.student_id;
  if v_user_id is not null then
    insert into public.notifications (user_id, title, message, type, link)
    values (
      v_user_id,
      'Scholarship Update: ' || new.scheme_name,
      'Status: ' || new.status::text,
      'scholarship',
      '/student/scholarships'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_scholarship_notify on public.scholarships;
create trigger on_scholarship_notify
  after insert or update on public.scholarships
  for each row execute function public.trg_notify_scholarship();
