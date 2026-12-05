-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 2: INITIAL NORMALIZED POSTGRESQL SCHEMA
-- ============================================================================

create extension if not exists "pgcrypto";

-- Custom Enums
do $$ begin
  create type public.user_role as enum ('student', 'faculty', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('pending_verification', 'pending_approval', 'active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.faculty_approval_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subject_type as enum ('Theory', 'Practical', 'Elective');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum ('present', 'absent', 'late');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.material_type as enum ('notes', 'syllabus', 'lab_manual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notice_category as enum ('Exam', 'Academic', 'Event', 'Scholarship', 'General');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.fee_status as enum ('Paid', 'Partial', 'Pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.scholarship_status as enum ('Eligible', 'Applied', 'Approved', 'Closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum ('Submitted', 'Evaluated', 'Late');
exception when duplicate_object then null; end $$;

-- Timestamp trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. users (mirrors auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.user_role not null,
  phone text,
  avatar_path text,
  account_status public.account_status not null default 'pending_verification',
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- 2. departments
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  hod_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_departments_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

-- 3. branches
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  code text not null unique,
  name text not null,
  degree text not null default 'B.Tech',
  duration_years smallint not null default 4 check (duration_years between 1 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_branches_department on public.branches(department_id);

create trigger trg_branches_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

-- 4. academic_sessions
create table if not exists public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_session_dates check (end_date > start_date)
);

-- 5. semesters
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  number smallint not null unique check (number between 1 and 8),
  label text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. students (includes authorized master records before self-registration)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete set null,
  enrollment_number text not null unique,
  institutional_email text not null unique,
  full_name text not null,
  branch_id uuid not null references public.branches(id) on delete restrict,
  semester_id uuid not null references public.semesters(id) on delete restrict,
  academic_session_id uuid references public.academic_sessions(id) on delete set null,
  section text not null default 'A',
  batch text not null default '2023-2027',
  cgpa numeric(4,2) check (cgpa is null or (cgpa >= 0 and cgpa <= 10)),
  phone text,
  is_master_authorized boolean not null default true,
  registered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_enrollment on public.students(enrollment_number);
create index if not exists idx_students_branch_sem on public.students(branch_id, semester_id);

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

-- 7. faculty
create table if not exists public.faculty (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete set null,
  faculty_id text not null unique,
  institutional_email text not null unique,
  full_name text not null,
  department_id uuid not null references public.departments(id) on delete restrict,
  designation text not null,
  phone text,
  office_location text,
  approval_status public.faculty_approval_status not null default 'pending',
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_faculty_code on public.faculty(faculty_id);
create index if not exists idx_faculty_department on public.faculty(department_id);
create index if not exists idx_faculty_approval on public.faculty(approval_status);

create trigger trg_faculty_updated_at
  before update on public.faculty
  for each row execute function public.set_updated_at();

-- 8. subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  branch_id uuid not null references public.branches(id) on delete restrict,
  semester_id uuid not null references public.semesters(id) on delete restrict,
  credits smallint not null default 3 check (credits between 1 and 10),
  subject_type public.subject_type not null default 'Theory',
  rgpv_scheme text not null default 'RGPV CBCS',
  syllabus_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subjects_branch_sem on public.subjects(branch_id, semester_id);

-- 9. student_subjects
create table if not exists public.student_subjects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  academic_session_id uuid not null references public.academic_sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, subject_id, academic_session_id)
);

create index if not exists idx_student_subjects_student on public.student_subjects(student_id);

-- 10. faculty_subjects
create table if not exists public.faculty_subjects (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  academic_session_id uuid not null references public.academic_sessions(id) on delete cascade,
  section text not null default 'A',
  created_at timestamptz not null default now(),
  unique (faculty_id, subject_id, academic_session_id, section)
);

create index if not exists idx_faculty_subjects_faculty on public.faculty_subjects(faculty_id);
create index if not exists idx_faculty_subjects_subject on public.faculty_subjects(subject_id);

-- 11. attendance_sessions
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  academic_session_id uuid not null references public.academic_sessions(id) on delete restrict,
  section text not null default 'A',
  session_date date not null,
  topic text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_id, section, session_date)
);

create index if not exists idx_attendance_sessions_subject on public.attendance_sessions(subject_id, session_date desc);

-- 12. attendance_records
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status public.attendance_status not null,
  marked_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create index if not exists idx_attendance_records_student on public.attendance_records(student_id);

-- 13. study_materials
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  uploaded_by uuid not null references public.faculty(id) on delete restrict,
  title text not null,
  unit_label text not null,
  material_type public.material_type not null default 'notes',
  storage_bucket text not null default 'notes',
  storage_path text not null,
  file_mime text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 26214400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_materials_subject on public.study_materials(subject_id);

-- 14. notices
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  body text,
  category public.notice_category not null default 'General',
  target_role text not null default 'all' check (target_role in ('all', 'student', 'faculty')),
  department_id uuid references public.departments(id) on delete set null,
  attachment_path text,
  is_pinned boolean not null default false,
  published_by uuid not null references public.users(id) on delete restrict,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notices_published_at on public.notices(published_at desc);

-- 15. fees
create table if not exists public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete restrict,
  academic_session_id uuid not null references public.academic_sessions(id) on delete restrict,
  tuition_fee numeric(10,2) not null check (tuition_fee >= 0),
  exam_fee numeric(10,2) not null default 0 check (exam_fee >= 0),
  lab_fee numeric(10,2) not null default 0 check (lab_fee >= 0),
  paid_amount numeric(10,2) not null default 0 check (paid_amount >= 0),
  due_date date not null,
  status public.fee_status not null default 'Pending',
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, semester_id, academic_session_id)
);

create index if not exists idx_fees_student on public.fees(student_id);

-- 16. scholarships
create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  scheme_name text not null,
  provider text not null,
  amount_label text not null,
  eligibility_notes text,
  deadline date,
  status public.scholarship_status not null default 'Eligible',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_scholarships_student on public.scholarships(student_id);

-- 17. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- 18. assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  faculty_id uuid not null references public.faculty(id) on delete restrict,
  section text not null default 'A',
  title text not null,
  description text,
  due_date timestamptz not null,
  max_marks integer not null default 20 check (max_marks > 0),
  attachment_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_assignments_subject on public.assignments(subject_id, due_date);

-- 19. submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  storage_path text not null,
  remarks text,
  obtained_marks integer check (obtained_marks is null or obtained_marks >= 0),
  status public.submission_status not null default 'Submitted',
  submitted_at timestamptz not null default now(),
  evaluated_at timestamptz,
  unique (assignment_id, student_id)
);

create index if not exists idx_submissions_student on public.submissions(student_id);

-- 20. audit_logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor on public.audit_logs(actor_user_id, created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, created_at desc);
