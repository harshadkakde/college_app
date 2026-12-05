# BIST Campus Connect — Production Deployment & Launch Guide

## 1. Production Supabase Setup
1. Create a production Supabase project in the nearest region (e.g. `ap-south-1` Mumbai).
2. Apply all SQL migrations in `supabase/migrations/` in chronological order:
   - `202612050001_initial_schema.sql`
   - `202612050002_rls_policies.sql`
   - `202612050003_auth_and_rpc.sql`
   - `202612050004_storage_buckets.sql`
   - `202612060001_phase3_student_enhancements.sql`
   - `202612060002_phase4_faculty_enhancements.sql`
   - `202612060003_private_admin_system.sql`
   - `202612060004_phase5_ecosystem.sql`
3. Configure **Authentication -> URL Configuration**:
   - Site URL: `https://<your-production-domain>`
   - Redirect URLs: `https://<your-production-domain>/reset-password`, `https://<your-production-domain>/admin/login`
4. Enable **Daily Automated Backups** (and Point-in-Time Recovery if on Pro plan) in Supabase Database Settings.
5. Provision the initial Super Admin using the SQL snippet in `README.md`.

## 2. Vercel Production Deployment
1. Sign in to Vercel CLI:
   ```bash
   vercel login
   ```
2. Link and configure production environment variables (never commit `.env.local`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_NAME=BIST Campus Connect`
   - `VITE_INSTITUTE_NAME=Bansal Institute of Science and Technology, Bhopal`
3. Deploy to production:
   ```bash
   vercel --prod
   ```
4. Attach your custom domain in Vercel Project Settings -> Domains (automatic HTTPS/TLS).

## 3. Controlled Pilot Launch Plan
1. **Stage 1 (Pilot Group)**: Import 1–2 sections (e.g. CSE 5th Sem Section A) + 3–5 faculty via Admin CSV Import.
2. **Stage 2 (Verification)**: Verify student OTP registration, faculty attendance marking, notes signed URLs, and notification delivery.
3. **Stage 3 (College-Wide Rollout)**: Import remaining departments, branches, and student master records via Admin CSV Import.
