# BIST Campus Connect — Phase 2 Backend & Security Architecture

## 1. PostgreSQL Database Schema
All 20 normalized tables are defined in [202612050001_initial_schema.sql](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/supabase/migrations/202612050001_initial_schema.sql) with UUID primary keys, foreign keys, unique constraints, indexes, and `updated_at` triggers:

- Identity & RBAC: `users`, `students`, `faculty`, `audit_logs`, `notifications`
- Academic Structure: `departments`, `branches`, `semesters`, `academic_sessions`, `subjects`, `student_subjects`, `faculty_subjects`
- Operations: `attendance_sessions`, `attendance_records`, `study_materials`, `notices`, `fees`, `scholarships`, `assignments`, `submissions`

## 2. Row-Level Security (RLS)
Defined in [202612050002_rls_policies.sql](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/supabase/migrations/202612050002_rls_policies.sql):
- **Students**: Can read only their own `students`, `student_subjects`, `attendance_records`, `fees`, `scholarships`, `submissions`, and `notifications`. Cannot read another student's records.
- **Faculty**: Must have `approval_status = 'approved'` AND `account_status = 'active'`. Can access only subjects/sections explicitly assigned in `faculty_subjects`.
- **Admin**: Verified server-side via `public.is_admin()`. Self-registration as `admin` is stripped in `handle_new_auth_user()`.

## 3. Authentication & Registration Workflows
Defined in [202612050003_auth_and_rpc.sql](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/supabase/migrations/202612050003_auth_and_rpc.sql) and [authService.ts](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/src/services/authService.ts):
- **Student Self-Registration**: Validates Enrollment Number + Institutional Email against `students` master records (`verify_student_master_record`), sends 6-digit Email OTP, verifies OTP, and activates the account (`activate_verified_student`).
- **Faculty Registration**: Creates a `faculty` record with `approval_status = 'pending'`. Permissions are never granted until Admin approval via `admin_review_faculty`.
- **Password Policy**: Minimum 8 characters, alphanumeric, and never allows Enrollment Number or Faculty ID as a password.

## 4. Secure Storage Buckets
Defined in [202612050004_storage_buckets.sql](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/supabase/migrations/202612050004_storage_buckets.sql) and [storageService.ts](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/src/services/storageService.ts):
- 6 private buckets (`public = false`): `notes`, `syllabus`, `notices`, `assignments`, `receipts`, `profile-photos`.
- Client + server MIME type and file-size enforcement; private documents accessed via short-lived signed URLs.

## 5. Sample Test Accounts (Clearly Labelled)
Seeded in [seed.sql](file:///c:/Users/harsh/OneDrive/Desktop/College%20app/supabase/seed.sql):
- **Sample Student Master Record**: `0112CS231042` (`0112cs231042@bistbhopal.ac.in`) — ready for self-registration + OTP flow.
- **Sample Student Master Record**: `0112CS231018` (`0112cs231018@bistbhopal.ac.in`).
- **Note**: Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code; only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` belong in `.env.local`.
