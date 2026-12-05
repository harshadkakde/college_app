# BIST Campus Connect — User & Installation Guides

## PWA Installation Instructions
### Windows (Chrome / Edge)
1. Open the production URL in Microsoft Edge or Google Chrome.
2. Click the **Install** icon in the address bar (or the **Install BIST Connect** prompt).
3. Launch from Start Menu or Desktop shortcut.

### Android (Chrome)
1. Open the production URL in Chrome.
2. Tap the **Install** banner or menu (`⋮`) -> **Install app** / **Add to Home screen**.

### iOS / iPadOS (Safari)
1. Open the production URL in Safari.
2. Tap the **Share** button -> **Add to Home Screen**.

---

## Student Guide
- **Register**: Open **Register** under Student Portal -> enter your RGPV Enrollment Number and institutional email -> verify the 6-digit Email OTP -> set a strong password.
- **Dashboard & Attendance**: View overall & subject-wise attendance (`(Present + Late) / Total Classes`), monthly trends, and calendar.
- **Notes, Syllabus & Assignments**: Download unit notes via secure links, inspect RGPV syllabus units, and upload assignment submissions.
- **Fees & Scholarships**: Review verified fee records, download receipts, and track scholarship status.

## Faculty Guide
- **Register**: Submit your Faculty ID and institutional email; an Administrator must approve your account before portal access is granted.
- **Mark Attendance**: Use the 9-step workflow (Session -> Branch -> Semester -> Subject -> Date/Slot -> Fetch Students -> Mark -> Review -> Publish). Export CSV or Print/PDF reports.
- **Notes, Notices & Assignments**: Upload PDF/PPTX/DOCX materials, publish targeted notices, and grade student submissions.

## Administrator Guide
- Access `/admin/login` privately (Email + Password + Email OTP).
- **Super Admin** (`/admin/administrators`): Issue one-time hashed invitations, assign granular permissions, deactivate admins, or revoke active sessions.
- **Operations**: Approve faculty registrations, import validated CSV master records, publish institution-wide notices, and audit `admin_activity_logs`.

## Known Limitations (Phase 6)
- Live database, storage, and email OTP operations require linking a production Supabase project in environment variables.
- Online fee payment gateway checkout is prepared as a verified ledger view; payment gateway webhook integration is deferred to institutional finance onboarding.
