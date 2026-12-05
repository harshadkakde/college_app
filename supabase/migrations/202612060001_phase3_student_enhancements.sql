-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 3: STUDENT APPLICATION ENHANCEMENTS
-- ============================================================================

-- 1. Support approved_leave in attendance_status
do $$ begin
  alter type public.attendance_status add value if not exists 'approved_leave';
exception when duplicate_object then null; end $$;

-- 2. Support Holiday in notice_category
do $$ begin
  alter type public.notice_category add value if not exists 'Holiday';
exception when duplicate_object then null; end $$;

-- 3. Add notification preferences to users
alter table public.users
  add column if not exists notification_preferences jsonb not null default '{
    "email_notices": true,
    "attendance_alerts": true,
    "assignment_reminders": true,
    "fee_reminders": true
  }'::jsonb;

-- 4. Add RGPV syllabus metadata & units to subjects
alter table public.subjects
  add column if not exists syllabus_units jsonb not null default '[]'::jsonb,
  add column if not exists official_syllabus_url text,
  add column if not exists previous_papers_url text,
  add column if not exists source_verified boolean not null default false,
  add column if not exists syllabus_updated_at date;

-- 5. Add application_url to scholarships
alter table public.scholarships
  add column if not exists application_url text;

-- 6. Fee payments history table
create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.fees(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  payment_mode text not null,
  transaction_ref text not null unique,
  paid_at timestamptz not null default now(),
  receipt_path text,
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_fee_payments_student on public.fee_payments(student_id, paid_at desc);

alter table public.fee_payments enable row level security;

create policy "fee_payments_select_own_or_admin" on public.fee_payments
  for select using (
    student_id = public.current_student_id()
    or public.is_admin()
  );

create policy "fee_payments_admin_write" on public.fee_payments
  for all using (public.is_admin()) with check (public.is_admin());
