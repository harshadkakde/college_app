-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 4: FACULTY APPLICATION ENHANCEMENTS
-- ============================================================================

-- 1. Extend material_type enum for Academic Resources
do $$ begin
  alter type public.material_type add value if not exists 'reference_book';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.material_type add value if not exists 'previous_paper';
exception when duplicate_object then null; end $$;

-- 2. Add description to study_materials and allow faculty to update/delete own uploads
alter table public.study_materials
  add column if not exists description text;

create policy "study_materials_faculty_update_own" on public.study_materials
  for update using (
    public.is_admin()
    or (public.is_approved_faculty() and uploaded_by = public.current_faculty_id())
  )
  with check (
    public.is_admin()
    or (public.is_approved_faculty() and uploaded_by = public.current_faculty_id())
  );

create policy "study_materials_faculty_delete_own" on public.study_materials
  for delete using (
    public.is_admin()
    or (public.is_approved_faculty() and uploaded_by = public.current_faculty_id())
  );

-- 3. Add expiry date to notices
alter table public.notices
  add column if not exists expires_at timestamptz;

-- 4. Add session_slot to attendance_sessions
alter table public.attendance_sessions
  add column if not exists session_slot text not null default 'Regular Lecture';

-- 5. Attendance correction history table
create table if not exists public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  record_id uuid not null references public.attendance_records(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  corrected_by uuid not null references public.faculty(id) on delete restrict,
  previous_status public.attendance_status not null,
  new_status public.attendance_status not null,
  reason text not null,
  corrected_at timestamptz not null default now()
);

create index if not exists idx_attendance_corrections_session
  on public.attendance_corrections(session_id, corrected_at desc);

alter table public.attendance_corrections enable row level security;

create policy "attendance_corrections_select_scoped" on public.attendance_corrections
  for select using (
    public.is_admin()
    or student_id = public.current_student_id()
    or corrected_by = public.current_faculty_id()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_corrections.session_id
        and s.faculty_id = public.current_faculty_id()
    )
  );

create policy "attendance_corrections_faculty_insert" on public.attendance_corrections
  for insert with check (
    public.is_admin()
    or (
      public.is_approved_faculty()
      and corrected_by = public.current_faculty_id()
      and exists (
        select 1 from public.attendance_sessions s
        where s.id = attendance_corrections.session_id
          and s.faculty_id = public.current_faculty_id()
      )
    )
  );
