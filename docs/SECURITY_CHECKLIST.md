# BIST Campus Connect — Application Security Checklist

- **No Secrets in Frontend**: Verified zero occurrences of `service_role`, `SUPABASE_SERVICE_ROLE_KEY`, or hardcoded credentials in `src/`. Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are used.
- **PostgreSQL Row-Level Security (RLS)**: Enabled on all 24 tables across `supabase/migrations/202612050001` through `202612060004`.
- **Role & Approval Enforcement**:
  - `public.is_admin()` verifies `users.role = 'admin'`, `users.account_status = 'active'`, AND `admin_profiles.account_status = 'active'`.
  - `public.is_super_admin()` and `public.admin_has_permission(key)` enforce granular admin permissions server-side.
  - `public.is_approved_faculty()` blocks unapproved faculty from all faculty tables and storage writes.
  - `handle_new_auth_user()` strips any self-registered `role = 'admin'` claim.
- **Private Admin Onboarding**:
  - Zero public links or hints to `/admin`, `/admin/login`, or `/admin/invite`.
  - Invitation keys are 24-byte `crypto.getRandomValues` tokens stored strictly as SHA-256 hashes (`token_hash`) with expiry, revocation, one-time use, and rate-limited verification (5 failed attempts / 15 min).
- **Storage Security**: All 6 buckets (`notes`, `syllabus`, `notices`, `assignments`, `receipts`, `profile-photos`) are private (`public = false`) with MIME & size limits and short-lived signed URLs.
- **PWA Shared-Device Safety**: Service Worker (`public/sw.js`) caches only static shell assets and explicitly skips `supabase.co`, `/rest/`, `/auth/`, and `/storage/` requests.
- **HTTP Security Headers**: Configured in `vercel.json` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`).
