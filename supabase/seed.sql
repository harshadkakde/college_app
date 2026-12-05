-- ============================================================================
-- BIST CAMPUS CONNECT — CLEARLY LABELLED SAMPLE DATA FOR TESTING
-- Note: Sample test accounts & master records only.
-- ============================================================================

insert into public.departments (code, name, hod_name) values
  ('CSE', 'Computer Science & Engineering', 'Dr. Rajesh Kumar Verma'),
  ('IT', 'Information Technology', 'Prof. Sunita Mishra'),
  ('EC', 'Electronics & Communication', 'Dr. Vivek Joshi'),
  ('ME', 'Mechanical Engineering', 'Dr. Sanjay Kulkarni'),
  ('CE', 'Civil Engineering', 'Prof. Anjali Tiwari')
on conflict (code) do nothing;

insert into public.branches (department_id, code, name, degree, duration_years)
select d.id, b.code, b.name, 'B.Tech', 4
from public.departments d
join (values
  ('CSE', 'CSE', 'Computer Science & Engineering'),
  ('CSE', 'AIML', 'CSE (Artificial Intelligence & Machine Learning)'),
  ('IT', 'IT', 'Information Technology'),
  ('EC', 'EC', 'Electronics & Communication Engineering'),
  ('ME', 'ME', 'Mechanical Engineering'),
  ('CE', 'CE', 'Civil Engineering')
) as b(dept_code, code, name) on d.code = b.dept_code
on conflict (code) do nothing;

insert into public.semesters (number, label) values
  (1, 'Semester 1'), (2, 'Semester 2'), (3, 'Semester 3'), (4, 'Semester 4'),
  (5, 'Semester 5'), (6, 'Semester 6'), (7, 'Semester 7'), (8, 'Semester 8')
on conflict (number) do nothing;

insert into public.academic_sessions (label, start_date, end_date, is_current) values
  ('2026-27', '2026-07-01', '2027-05-31', true)
on conflict (label) do nothing;

-- Sample RGPV Subjects (CSE Sem 5)
insert into public.subjects (code, name, branch_id, semester_id, credits, subject_type, rgpv_scheme)
select s.code, s.name, br.id, sem.id, s.credits, s.stype::public.subject_type, 'RGPV CBCS'
from (values
  ('CS-501', 'Theory of Computation', 4, 'Theory'),
  ('CS-502', 'Database Management Systems', 4, 'Theory'),
  ('CS-503', 'Data Analytics & Visualization', 3, 'Elective'),
  ('CS-504', 'Internet & Web Technology', 3, 'Theory'),
  ('CS-505', 'DBMS & Web Technology Lab', 2, 'Practical')
) as s(code, name, credits, stype)
cross join (select id from public.branches where code = 'CSE' limit 1) br
cross join (select id from public.semesters where number = 5 limit 1) sem
on conflict (code) do nothing;

-- Sample Authorized Student Master Records (pre-populated before self-registration)
insert into public.students (
  enrollment_number, institutional_email, full_name, branch_id, semester_id,
  academic_session_id, section, batch, cgpa, is_master_authorized
)
select
  st.enrollment, st.email, st.full_name, br.id, sem.id, sess.id, st.section, '2023-2027', st.cgpa, true
from (values
  ('0112CS231042', '0112cs231042@bistbhopal.ac.in', 'Aarav Sharma (Sample)', 'A', 8.46),
  ('0112CS231018', '0112cs231018@bistbhopal.ac.in', 'Ananya Verma (Sample)', 'A', 8.92),
  ('0112CS231077', '0112cs231077@bistbhopal.ac.in', 'Rohan Patel (Sample)', 'A', 7.64)
) as st(enrollment, email, full_name, section, cgpa)
cross join (select id from public.branches where code = 'CSE' limit 1) br
cross join (select id from public.semesters where number = 5 limit 1) sem
cross join (select id from public.academic_sessions where is_current = true limit 1) sess
on conflict (enrollment_number) do nothing;
