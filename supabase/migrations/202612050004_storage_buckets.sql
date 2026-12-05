-- ============================================================================
-- BIST CAMPUS CONNECT — PHASE 2: SECURE STORAGE BUCKETS & POLICIES
-- ============================================================================

-- All buckets are private (public = false) to enforce signed URLs / authenticated access
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('notes', 'notes', false, 26214400, array['application/pdf', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('syllabus', 'syllabus', false, 15728640, array['application/pdf']),
  ('notices', 'notices', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg']),
  ('assignments', 'assignments', false, 26214400, array['application/pdf', 'application/zip', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('receipts', 'receipts', false, 5242880, array['application/pdf']),
  ('profile-photos', 'profile-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Notes: approved faculty & admin can upload; authenticated students/faculty can read
create policy "storage_notes_read" on storage.objects
  for select using (bucket_id = 'notes' and auth.role() = 'authenticated');

create policy "storage_notes_faculty_upload" on storage.objects
  for insert with check (
    bucket_id = 'notes' and (public.is_approved_faculty() or public.is_admin())
  );

-- Syllabus: admin & approved faculty upload; authenticated read
create policy "storage_syllabus_read" on storage.objects
  for select using (bucket_id = 'syllabus' and auth.role() = 'authenticated');

create policy "storage_syllabus_write" on storage.objects
  for insert with check (
    bucket_id = 'syllabus' and (public.is_approved_faculty() or public.is_admin())
  );

-- Notices: admin & approved faculty upload; authenticated read
create policy "storage_notices_read" on storage.objects
  for select using (bucket_id = 'notices' and auth.role() = 'authenticated');

create policy "storage_notices_write" on storage.objects
  for insert with check (
    bucket_id = 'notices' and (public.is_approved_faculty() or public.is_admin())
  );

-- Assignments: students upload under their own uid folder (<uid>/...); faculty/admin read
create policy "storage_assignments_read" on storage.objects
  for select using (
    bucket_id = 'assignments'
    and (
      public.is_admin()
      or public.is_approved_faculty()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

create policy "storage_assignments_upload" on storage.objects
  for insert with check (
    bucket_id = 'assignments'
    and (
      public.is_admin()
      or public.is_approved_faculty()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- Receipts: strictly private to owner (<uid>/...) or admin
create policy "storage_receipts_read" on storage.objects
  for select using (
    bucket_id = 'receipts'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

create policy "storage_receipts_admin_write" on storage.objects
  for insert with check (bucket_id = 'receipts' and public.is_admin());

-- Profile photos: owner uploads/reads under <uid>/...
create policy "storage_profile_photos_read" on storage.objects
  for select using (bucket_id = 'profile-photos' and auth.role() = 'authenticated');

create policy "storage_profile_photos_write" on storage.objects
  for insert with check (
    bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
