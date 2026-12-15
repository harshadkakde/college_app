# BIST Campus Connect — Final Architecture Documentation

## 1. System Overview
BIST Campus Connect (Bansal Institute of Science and Technology, Bhopal) is a multi-portal academic platform built on a shared **Supabase** backend (Auth, PostgreSQL 17, Row Level Security, Storage, Edge Functions) and two decoupled React + TypeScript + Vite frontends:

1. **Public Website & Campus Application** (root `/`, `src/`)
   - Public institutional website (`/`, `/about`, `/features`, `/students`, `/faculty`, `/demo`, `/faq`, `/contact`) with zero dashboard sidebars.
   - Isolated Demo Mode (`/demo`, `/app/demo/student`, `/app/demo/faculty`) using synthetic data with zero database writes.
   - Authenticated Student & Faculty application (`/app/login`, `/app/student/*`, `/app/faculty/*`) with PWA support (`manifest.webmanifest`, `sw.js`).
   - Light Theme (`#FFFFFF` + `#C94C4C` Coastal Red) & Dark Theme (`#101010` + `#B7F34A` Lime Green), Google Sans typography, Motion animations.

2. **Super Admin Control Panel & Automation Center** (`admin-portal/`)
   - Separate enterprise SaaS application (`75%` White, `15%` Coastal Red, `10%` Neutral Grey).
   - Private, invitation-only administrator access (no public admin registration).
   - Centralized **13-module Automation & Operations Center** (`AutomationCenterPage.tsx`) covering Overview, Approval Center, Database Manager, User/Academic/Attendance/Content Automation, Notification Center, Deployment Manager, Security Center, Workflow History, Monitoring & Reports, and Automation Settings.

## 2. Backend & Security Architecture
- **PostgreSQL 17 (`rxnipmbnulnteinunxxq`)**: `40` public tables with `100%` RLS enabled (`73+` policies).
- **Role-Based Access Control**: Server-side helper functions (`is_admin()`, `is_super_admin()`, `admin_has_permission()`, `is_approved_faculty()`, `current_student_id()`, `current_faculty_id()`).
- **Approval Engine**: Policy-driven workflows (`automatic`, `requires_approval`, `restricted`) with idempotency keys, `FOR UPDATE` row locking, self-approval blocking, and `admin_activity_logs`.
- **Monitoring & Error Telemetry**: `monitoring_incidents`, `app_error_logs`, `notify_admins()` triggers, and `get_system_monitoring_snapshot()`.
