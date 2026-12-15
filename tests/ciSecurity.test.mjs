import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('ci.yml does not bypass npm audit with || true and checks both apps', () => {
  const ci = fs.readFileSync(path.join(rootDir, '.github/workflows/ci.yml'), 'utf8');
  assert.equal(ci.includes('|| true'), false, 'ci.yml must not silence audit/check failures with || true');
  assert.match(ci, /validate-campus-app:/);
  assert.match(ci, /validate-admin-portal:/);
  assert.match(ci, /npm audit --audit-level=high/);
});

test('manual-release.yml is strictly manual, protected, and validates commit & target', () => {
  const rel = fs.readFileSync(path.join(rootDir, '.github/workflows/manual-release.yml'), 'utf8');
  assert.match(rel, /workflow_dispatch:/);
  assert.equal(/\bon:\s*\n\s*(push|pull_request):/m.test(rel), false, 'manual-release.yml must never trigger on push/PR');
  assert.match(rel, /environment:\s*production/);
  assert.match(rel, /git merge-base --is-ancestor/);
  assert.match(rel, /\^\[0-9a-fA-F\]\{7,40\}\$/);
  assert.match(rel, /both\|campus-app\|admin-portal/);
});

test('202612100003_phase4_deployment_releases.sql enforces authorization, approval, and validation', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/202612100003_phase4_deployment_releases.sql'),
    'utf8'
  );
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /public\.is_super_admin\(\)/);
  assert.match(sql, /v_rel\.requested_by\s*=\s*auth\.uid\(\)/);
  assert.match(sql, /v_rel\.ci_status\s*<>\s*'passed'/);
  assert.match(sql, /v_rel\.approval_status\s*<>\s*'approved'/);
  assert.match(sql, /admin_activity_logs/);
  assert.equal(/values\s*\([^)]*'passed'/i.test(sql), false, 'request_deployment_release must not hardcode ci_status = passed');
  assert.match(sql, /create unique index if not exists uq_deployment_releases_pending\s+on public\.deployment_releases\s*\(lower\(commit_sha\),\s*target_app\)\s+where approval_status = 'pending_approval'/i);
  assert.match(sql, /when unique_violation then/i);
});

test('202612100002_phase3_db_academic_automation.sql enforces least-privilege backup permissions', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/202612100002_phase3_db_academic_automation.sql'),
    'utf8'
  );
  assert.match(sql, /revoke all on table public\.db_backup_verifications from public, anon, authenticated;/i);
  assert.match(sql, /grant select, insert on table public\.db_backup_verifications to authenticated;/i);
  assert.match(sql, /create policy "db_backup_verifications_admin_read" on public\.db_backup_verifications\s+for select using \(public\.is_admin\(\)\)/i);
  assert.match(sql, /create policy "db_backup_verifications_super_admin_insert" on public\.db_backup_verifications\s+for insert with check \(public\.is_super_admin\(\) and verified_by = auth\.uid\(\)\)/i);
  assert.equal(/on public\.db_backup_verifications\s+for (all|update|delete)/i.test(sql), false, 'db_backup_verifications must not allow UPDATE or DELETE policies');
});

test('MFA verification requires aal2 and verified factor; never hardcoded true', () => {
  const adminSql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/202612060003_private_admin_system.sql'),
    'utf8'
  );
  const provSql = fs.readFileSync(
    path.join(rootDir, 'supabase/provision_super_admin.sql'),
    'utf8'
  );
  assert.match(adminSql, /create or replace function public\.has_verified_aal2_mfa\(\)/i);
  assert.match(adminSql, /auth\.jwt\(\)->>'aal'.*'aal2'/i);
  assert.match(adminSql, /from auth\.mfa_factors/i);
  assert.match(adminSql, /mfa_verified = public\.has_verified_aal2_mfa\(\)/i);
  assert.equal(/mfa_verified\s*=\s*true/i.test(adminSql), false, '202612060003 must not hardcode mfa_verified = true');
  assert.equal(/mfa_verified\s*=\s*true/i.test(provSql), false, 'provision_super_admin.sql must not hardcode mfa_verified = true');
});

test('attendance_corrections_faculty_insert enforces session ownership and feature flag', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/202612090001_super_admin_portal.sql'),
    'utf8'
  );
  assert.match(sql, /public\.is_feature_enabled\('attendance_corrections'\)/i);
  assert.match(sql, /from public\.attendance_sessions s\s+where s\.id = attendance_corrections\.session_id\s+and s\.faculty_id = public\.current_faculty_id\(\)/i);
});

test('manual-backup.yml is manual-only, encrypted, RLS-safe, and verifies all 6 buckets', () => {
  const yml = fs.readFileSync(path.join(rootDir, '.github/workflows/manual-backup.yml'), 'utf8');
  assert.match(yml, /workflow_dispatch:/);
  assert.equal(/\bon:\s*\n\s*(push|pull_request):/m.test(yml), false);
  assert.match(yml, /environment:\s*production/);
  assert.match(yml, /postgresql-client-17/);
  assert.match(yml, /pg_restore --list/);
  assert.match(yml, /--cipher-algo AES256/);
  assert.equal(/pg_dump\s+"\$DB_URL"/.test(yml), false, 'DB_URL must not be passed in pg_dump argv');
  for (const bucket of ['notes', 'syllabus', 'notices', 'assignments', 'receipts', 'profile-photos']) {
    assert.ok(yml.includes(bucket), `Missing bucket ${bucket}`);
  }
});
