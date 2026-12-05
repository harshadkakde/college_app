# BIST Campus Connect — Phase 1 Foundation

Official frontend foundation for **Bansal Institute of Science and Technology, Bhopal** (Affiliated to RGPV).

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** with custom CSS Design Tokens
- **Motion (`motion/react`)** for page transitions, cards, drawers, modals, and micro-interactions
- **Lucide React** icons
- **React Router v7**
- **Supabase JS (`@supabase/supabase-js`)** integration-ready client (Phase 2 backend)
- **PWA Manifest** (`public/manifest.webmanifest`) for installability on Windows, Android, and iOS

## Design System & Theme Architecture

- **Font**: `Google Sans` across both themes.
- **Light Mode**: 75% White (`#FFFFFF`) & 25% Coastal Red (`#C94C4C`) with neutral supporting shades.
- **Dark Mode**: 75% Black (`#101010`) & 25% Lime Green (`#B7F34A`) with neutral supporting shades.
- **No-Flash Theme Boot**: Inline `<script>` in `index.html` resolves `localStorage` or OS preference (`prefers-color-scheme`) before first paint.
- **Theme Toggles**: Available on Welcome/Login screens, Student Dashboard, Faculty Dashboard, and Settings pages.

## Folder Architecture

```text
src/
├── components/
│   ├── common/       # BrandLogo, ThemeToggle, PageHeader, StatCard
│   ├── motion/       # PageTransition, StaggerGrid, StaggerItem
│   └── ui/           # Button, Card, Input, Badge, Modal, ProgressBar, Skeleton
├── hooks/            # useTheme
├── integrations/     # supabase/client.ts
├── layouts/          # AuthLayout, DashboardShell (desktop sidebar + mobile bottom bar & drawer)
├── pages/
│   ├── admin/        # Restricted Admin Dashboard shell
│   ├── auth/         # Welcome, Student/Faculty Login & Register, Forgot/Reset Password
│   ├── faculty/      # 7 Faculty portal views
│   └── student/      # 11 Student portal views
├── routes/           # AppRouter
├── services/         # authService (Supabase-ready, no fake auth), campusData
├── styles/           # tokens.css (CSS custom properties)
├── types/            # Shared TypeScript interfaces
└── utils/            # cn helper
```

## Getting Started

1. Copy `.env.example` to `.env.local` (optional in Phase 1; required for Phase 2 Supabase connection).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Private Super Admin Provisioning & Invitation-Only Onboarding

The Admin Portal is completely hidden from public login and registration screens.

1. **Initial Super Admin Provisioning (Server-Side Only)**:
   - Create the owner's user in Supabase Auth (Dashboard -> Authentication -> Users, with email verified).
   - Run the following SQL in the Supabase SQL Editor (never commit credentials to the repository):
     ```sql
     update public.users set role = 'admin', account_status = 'active', email_verified_at = now()
     where email = 'superadmin@bistbhopal.ac.in';

     insert into public.admin_profiles (user_id, admin_code, verified_email, full_name, is_super_admin, account_status, mfa_verified)
     select id, 'SUP-001', email, full_name, true, 'active', true
     from public.users where email = 'superadmin@bistbhopal.ac.in';
     ```
2. **Private Admin Login**: Navigate directly to `/admin/login` (requires verified email, password, and 6-digit Email OTP).
3. **Inviting New Administrators**:
   - Super Admin signs in and opens `/admin/administrators`.
   - Enters the authorized person's email, selects granular permissions, and generates a one-time invitation key (stored only as a SHA-256 hash).
   - Shares the key and private route `/admin/invite` with the invitee, who verifies the key, completes Email OTP verification, and sets their password.

