-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 2: ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Helper functions (SECURITY DEFINER with locked search_path)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and role = 'admin'
      and account_status = 'active'
  );
$$;

create or replace function public.is_approved_faculty()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.faculty f
    join public.users u on u.id = f.user_id
    where f.user_id = auth.uid()
      and u.role = 'faculty'
      and u.account_status = 'active'
      and f.approval_status = 'approved'
  );
$$;

create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.id
  from public.students s
  join public.users u on u.id = s.user_id
  where s.user_id = auth.uid()
    and u.account_status = 'active';
$$;

create or replace function public.current_faculty_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select f.id
  from public.faculty f
  join public.users u on u.id = f.user_id
  where f.user_id = auth.uid()
    and u.account_status = 'active'
    and f.approval_status = 'approved';
$$;

create or replace function public.faculty_teaches_subject(p_subject_id uuid, p_section text default null)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.faculty_subjects fs
    where fs.faculty_id = public.current_faculty_id()
      and fs.subject_id = p_subject_id
      and (p_section is null or fs.section = p_section)
  );
$$;

create or replace function public.faculty_teaches_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.student_subjects ss
    join public.faculty_subjects fs on fs.subject_id = ss.subject_id
      and fs.academic_session_id = ss.academic_session_id
    where ss.student_id = p_student_id
      and fs.faculty_id = public.current_faculty_id()
  );
$$;

-- Enable RLS on all 20 tables
alter table public.users enable row level security;
alter table public.departments enable row level security;
alter table public.branches enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.semesters enable row level security;
alter table public.students enable row level security;
alter table public.faculty enable row level security;
alter table public.subjects enable row level security;
alter table public.student_subjects enable row level security;
alter table public.faculty_subjects enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.study_materials enable row level security;
alter table public.notices enable row level security;
alter table public.fees enable row level security;
alter table public.scholarships enable row level security;
alter table public.notifications enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.audit_logs enable row level security;

-- 1. users
create policy "users_select_own_or_admin" on public.users
  for select using (id = auth.uid() or public.is_admin());

create policy "users_update_own_safe" on public.users
  for update using (id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (id = auth.uid() and role = public.current_user_role())
  );

-- 2-5. Reference catalog tables (read by authenticated users, write by admin)
create policy "departments_read_auth" on public.departments
  for select using (auth.role() = 'authenticated');
create policy "departments_admin_write" on public.departments
  for all using (public.is_admin()) with check (public.is_admin());

create policy "branches_read_auth" on public.branches
  for select using (auth.role() = 'authenticated');
create policy "branches_admin_write" on public.branches
  for all using (public.is_admin()) with check (public.is_admin());

create policy "sessions_read_auth" on public.academic_sessions
  for select using (auth.role() = 'authenticated');
create policy "sessions_admin_write" on public.academic_sessions
  for all using (public.is_admin()) with check (public.is_admin());

create policy "semesters_read_auth" on public.semesters
  for select using (auth.role() = 'authenticated');
create policy "semesters_admin_write" on public.semesters
  for all using (public.is_admin()) with check (public.is_admin());

-- 6. students (strict isolation)
create policy "students_select_scoped" on public.students
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or (public.is_approved_faculty() and public.faculty_teaches_student(id))
  );

create policy "students_admin_write" on public.students
  for all using (public.is_admin()) with check (public.is_admin());

-- 7. faculty
create policy "faculty_select_own_or_admin" on public.faculty
  for select using (
    user_id = auth.uid()
    or public.is_admin()
  );

create policy "faculty_admin_write" on public.faculty
  for all using (public.is_admin()) with check (public.is_admin());

-- 8. subjects
create policy "subjects_read_auth" on public.subjects
  for select using (auth.role() = 'authenticated');
create policy "subjects_admin_write" on public.subjects
  for all using (public.is_admin()) with check (public.is_admin());

-- 9. student_subjects
create policy "student_subjects_select_scoped" on public.student_subjects
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
    or (public.is_approved_faculty() and public.faculty_teaches_subject(subject_id))
  );
create policy "student_subjects_admin_write" on public.student_subjects
  for all using (public.is_admin()) with check (public.is_admin());

-- 10. faculty_subjects
create policy "faculty_subjects_select_scoped" on public.faculty_subjects
  for select using (
    faculty_id = public.current_faculty_id()
    or public.is_admin()
  );
create policy "faculty_subjects_admin_write" on public.faculty_subjects
  for all using (public.is_admin()) with check (public.is_admin());

-- 11. attendance_sessions
create policy "attendance_sessions_select_scoped" on public.attendance_sessions
  for select using (
    public.is_admin()
    or (public.is_approved_faculty() and faculty_id = public.current_faculty_id())
    or exists (
      select 1 from public.student_subjects ss
      where ss.student_id = public.current_student_id()
        and ss.subject_id = attendance_sessions.subject_id
    )
  );

create policy "attendance_sessions_faculty_insert" on public.attendance_sessions
  for insert with check (
    public.is_admin()
    or (
      public.is_approved_faculty()
      and faculty_id = public.current_faculty_id()
      and public.faculty_teaches_subject(subject_id, section)
    )
  );

create policy "attendance_sessions_faculty_update" on public.attendance_sessions
  for update using (
    public.is_admin()
    or (public.is_approved_faculty() and faculty_id = public.current_faculty_id())
  );

-- 12. attendance_records
create policy "attendance_records_select_scoped" on public.attendance_records
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and s.faculty_id = public.current_faculty_id()
    )
  );

create policy "attendance_records_faculty_write" on public.attendance_records
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and s.faculty_id = public.current_faculty_id()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and s.faculty_id = public.current_faculty_id()
    )
  );

-- 13. study_materials
create policy "study_materials_select_scoped" on public.study_materials
  for select using (
    public.is_admin()
    or (public.is_approved_faculty() and public.faculty_teaches_subject(subject_id))
    or exists (
      select 1 from public.student_subjects ss
      where ss.student_id = public.current_student_id()
        and ss.subject_id = study_materials.subject_id
    )
  );

create policy "study_materials_faculty_insert" on public.study_materials
  for insert with check (
    public.is_admin()
    or (
      public.is_approved_faculty()
      and uploaded_by = public.current_faculty_id()
      and public.faculty_teaches_subject(subject_id)
    )
  );

-- 14. notices
create policy "notices_select_role_scoped" on public.notices
  for select using (
    public.is_admin()
    or (
      auth.role() = 'authenticated'
      and (target_role = 'all' or target_role = public.current_user_role()::text)
    )
  );

create policy "notices_faculty_admin_insert" on public.notices
  for insert with check (
    public.is_admin()
    or (public.is_approved_faculty() and published_by = auth.uid())
  );

-- 15. fees (strict student isolation + admin)
create policy "fees_select_own_or_admin" on public.fees
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
  );
create policy "fees_admin_write" on public.fees
  for all using (public.is_admin()) with check (public.is_admin());

-- 16. scholarships (strict student isolation + admin)
create policy "scholarships_select_own_or_admin" on public.scholarships
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
  );
create policy "scholarships_admin_write" on public.scholarships
  for all using (public.is_admin()) with check (public.is_admin());

-- 17. notifications
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());
create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid());

-- 18. assignments
create policy "assignments_select_scoped" on public.assignments
  for select using (
    public.is_admin()
    or (public.is_approved_faculty() and faculty_id = public.current_faculty_id())
    or exists (
      select 1 from public.student_subjects ss
      where ss.student_id = public.current_student_id()
        and ss.subject_id = assignments.subject_id
    )
  );

create policy "assignments_faculty_write" on public.assignments
  for all using (
    public.is_admin()
    or (
      public.is_approved_faculty()
      and faculty_id = public.current_faculty_id()
      and public.faculty_teaches_subject(subject_id, section)
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved_faculty()
      and faculty_id = public.current_faculty_id()
      and public.faculty_teaches_subject(subject_id, section)
    )
  );

-- 19. submissions
create policy "submissions_select_scoped" on public.submissions
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and a.faculty_id = public.current_faculty_id()
    )
  );

create policy "submissions_student_insert" on public.submissions
  for insert with check (
    student_id = public.current_student_id()
  );

create policy "submissions_faculty_grade" on public.submissions
  for update using (
    public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and a.faculty_id = public.current_faculty_id()
    )
  );

-- 20. audit_logs (admin read-only; inserts via security definer RPC)
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());
