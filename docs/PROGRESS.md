# Implementation Progress
> Updated: 2026-11-21

---

## Environment
| Tool | Version | Notes |
|---|---|---|
| Java | 17.0.16 (openjdk@17 via Homebrew) | JAVA_HOME=/opt/homebrew/opt/openjdk@17 |
| Maven | via system mvn | JAVA_HOME override required |
| Node | v22.18.0 | via nvm |
| Docker | 28.5.2 | MySQL 8 + MailHog running |

## To Run the Stack
```bash
# 1. Start Docker containers (from /fsad/)
docker compose up -d

# 2. Start backend (from /fsad/backend/)
JAVA_HOME=/opt/homebrew/opt/openjdk@17 mvn spring-boot:run

# 3. Start frontend (from /fsad/frontend/)
npm run dev
```

Credentials:
- Admin: admin@portal.com / Admin@1234
- MailHog UI: http://localhost:8025

## Infrastructure
- [x] docker-compose.yml (MySQL 8 + MailHog)
- [x] MySQL running on :3306
- [x] MailHog running on :1025 (web :8025)

## Sprint 1 — Backend Foundation
- [x] B1a: Spring Boot project (pom.xml)
- [x] B1b: application.yml
- [x] B1c: Liquibase V1__init.sql (10 tables + seed: 10 categories + admin user)
- [x] B2: JPA entities + repositories (all 10 entities, all repositories)
- [x] B3: JWT security (JwtUtil, JwtAuthFilter, SecurityConfig, LoginAttemptService)
- [x] B4: Auth endpoints (register, verify, login, refresh, logout, forgot/reset password)
- [x] B9: EmailService + MailHog

## Sprint 2 — Core Backend
- [x] B5: Job endpoints (search, CRUD, employer mine, applicants list)
- [x] B6: Application endpoints (submit, withdraw, status update, CV download)
- [x] B7: Profile endpoints (applicant + employer)
- [x] B10: Account settings (change password)
- [x] B11: Saved jobs endpoints
- [x] B12: Categories endpoints

## Sprint 3 — Admin Backend
- [x] B8: All admin endpoints (employers, users, jobs, stats, audit, CSV export)

## Sprint 4 — Frontend Foundation
- [x] F1: Vite project, design tokens (tokens.css), global CSS, shared components
       (Button, FormField, StatusBadge, ConfirmModal, Pagination, Spinner, EmptyState,
        FileUpload, ToastContainer)
- [x] F2: axios client (JWT interceptor + 401 refresh queue), Zustand stores (authStore,
       toastStore), AppRouter, ProtectedRoute, all layouts (Guest/Applicant/Employer/Admin)

## Sprint 5 — Auth UX
- [x] Login, Register (2-step), ForgotPassword, ResetPassword, EmailVerification

## Sprint 6 — Public Pages
- [x] Home, JobListings (filter sidebar), JobDetail (apply modal + bookmark)

## Sprint 7 — Applicant UX
- [x] ApplicantDashboard, MyApplications (withdraw), SavedJobs, ApplicantProfile (skills tags + CV upload)
- [x] AccountSettings (change password → logout all sessions)

## Sprint 8 — Employer UX
- [x] EmployerDashboard, MyJobPosts, PostJob (duplicate warning modal), EditJob
- [x] JobApplicants (status update + CV download), CompanyProfile (logo upload)

## Sprint 9 — Admin UX
- [x] AdminDashboard, PendingEmployers (reject with reason), ManageUsers (suspend + CSV export)
- [x] ManageJobs (delete with confirm), AuditLog

## Sprint 10 — Polish
- [x] Error pages (403, 404)
- [ ] Loading skeletons across pages
- [ ] Accessibility audit (axe DevTools)
- [ ] Cross-browser smoke test (Chrome + Firefox)
- [ ] Backend unit tests (service layer ≥70% JaCoCo)

---

## Smoke Test Results (2026-11-21)
| Test | Result |
|---|---|
| GET /api/categories | ✅ 10 categories returned |
| GET /api/jobs (public) | ✅ Empty page response |
| POST /api/auth/register (APPLICANT) | ✅ Success + email sent |
| GET /api/auth/verify?token=... | ✅ Account verified |
| POST /api/auth/login (APPLICANT) | ✅ JWT tokens returned |
| POST /api/auth/login (ADMIN) | ✅ JWT tokens returned |
| GET /api/admin/stats (admin JWT) | ✅ Stats object returned |
| MailHog email delivery | ✅ Verification email received |
| Frontend at :5173 | ✅ HTTP 200 |
| TypeScript compile | ✅ Zero errors |

## Issues / Blockers
- None currently
