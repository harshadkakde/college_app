# BIST Campus Connect — Database Documentation

- **Project Ref**: `rxnipmbnulnteinunxxq` (`ap-southeast-2`, PostgreSQL `17.12`)
- **Applied Migrations (`13` total)**:
  1. `202612050001_initial_schema` — 20 core academic & identity tables + enums.
  2. `202612050002_rls_policies` — RLS enabled on all 20 tables + `SECURITY DEFINER` helpers.
  3. `202612050003_auth_and_rpc` — Enrollment verification, `handle_new_auth_user` trigger, OTP student activation, `admin_review_faculty`, audit RPC.
  4. `202612050004_storage_buckets` — 6 private buckets (`notes`, `syllabus`, `notices`, `assignments`, `receipts`, `profile-photos`) + storage RLS.
  5. `202612060001_phase3_student_enhancements` — `approved_leave`, `Holiday`, `fee_payments`, RGPV syllabus metadata.
  6. `202612060002_phase4_faculty_enhancements` — `attendance_corrections`, faculty material edit/delete RLS, notice expiry.
  7. `202612060003_private_admin_system` — `admin_profiles`, `admin_invitations` (SHA-256 `token_hash`), `admin_permissions`, `admin_activity_logs`, `is_super_admin()`.
  8. `202612060004_phase5_ecosystem` — `academic_calendar_events`, `rgpv_resources`, notification triggers.
  9. `202612090001_super_admin_portal` — `registration_requests`, `system_settings`, `feature_flags`, server-side `is_feature_enabled()`.
  10. `202612100001_automation_operations_center` — `automation_workflows`, `automation_executions`, `automation_approvals`, `automation_execution_logs`.
  11. `202612100002_phase3_db_academic_automation` — `db_migration_plans`, `db_backup_verifications` (least-privilege `REVOKE ALL` + `GRANT SELECT, INSERT`).
  12. `202612100003_phase4_deployment_releases` — `deployment_releases` + `uq_deployment_releases_pending` partial unique index + RPCs.
  13. `202612140001_phase5_monitoring_security` — `monitoring_incidents`, `app_error_logs`, `notify_admins()`, monitoring triggers, `get_system_monitoring_snapshot()`.

## Key Constraints & Integrity
- UUID primary keys (`gen_random_uuid()`), foreign keys with `on delete restrict` / `cascade` / `set null` as appropriate.
- `uq_deployment_releases_pending`: prevents concurrent duplicate pending release requests on `(lower(commit_sha), target_app)`.
- `db_backup_verifications`, `monitoring_incidents`, and `app_error_logs`: `REVOKE ALL` from `public, anon, authenticated`; `GRANT SELECT` (plus `INSERT` on `db_backup_verifications` for Super Admin) with RLS enforcement.
