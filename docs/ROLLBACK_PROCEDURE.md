# BIST Campus Connect — Manual Production Rollback Procedure

## 1. Frontend Rollback (Vercel)
1. Open **Vercel Dashboard** → select the affected project (`bist-college-campus-connect` or `admin-portal`).
2. Go to **Deployments**, locate the previous verified `Ready` production deployment.
3. Click **`...` → Promote to Production** (instant atomic edge rollback, zero rebuild required).
4. Record the rollback in the Admin Portal (`deployment_releases` status = `rolled_back`).

## 2. Source Code Rollback (GitHub)
1. Identify the problematic commit SHA on `main`.
2. Create a revert commit (`git revert <sha>`) and push to trigger the CI pipeline (`.github/workflows/ci.yml`).
3. Once CI passes, trigger `.github/workflows/manual-release.yml` with the new commit SHA and obtain Protected Environment reviewer approval.

## 3. Database Migration Policy (No Automatic Rollback)
- **Never** automatically roll back production PostgreSQL migrations.
- Any schema recovery must be authored as a forward-fix migration, analyzed for destructive SQL in the Admin Portal **Database Manager**, reviewed by the Super Admin, and applied only after verifying a fresh database backup.
