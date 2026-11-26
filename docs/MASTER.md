# Job Application Portal — Master Steering Document
> Project ID: KT_JSP_016 | Last updated: 2026-11-20

This is the single source of truth for tracking and steering the entire implementation. Read this first. All other docs in this folder go deeper on specific areas.

---

## Documents in This Folder

| File | Purpose |
|---|---|
| `MASTER.md` | ← You are here. Progress tracking, decisions, sprint checklist |
| `BACKEND.md` | Spring Boot 3 REST API — full plan, endpoints, security, email |
| `FRONTEND.md` | Vite + React + TypeScript SPA — routing, pages, components, UX |
| `DB_SCHEMA.md` | MySQL 8 schema, indexes, constraints (from KT_JSP_016-DD) |
| `API_CONTRACTS.md` | All REST endpoints with request/response shapes |
| `UX_FLOWS.md` | Per-screen wireframe notes, user flows, accessibility rules |

---

## Architecture Decision

The original docs (KT_JSP_016) specify Spring Boot + Thymeleaf server-side rendering. We are adapting to a **decoupled architecture**:

| Layer | Technology | Reason |
|---|---|---|
| Frontend | Vite + React 18 + TypeScript | SPA, minimalist design, better DX |
| Backend | Spring Boot 3 REST API | Same stack, JSON responses instead of Thymeleaf |
| Auth | JWT (access 15min + refresh 7d, httpOnly cookies) | Replaces stateful sessions; still supports suspend/force-logout |
| Database | MySQL 8 | Identical schema to SRS docs |
| Email | JavaMailSender → MailHog (dev) | Identical to docs |
| File storage | Local filesystem | Identical to docs |

All 56 Functional Requirements from the SRS are preserved. URL paths match the UI Flow document exactly.

---

## Repository Structure

```
fsad/
├── docs/              ← This folder (implementation plans)
├── backend/           ← Spring Boot 3 Maven project
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/jsp/
│       │   ├── config/
│       │   ├── controller/
│       │   ├── service/
│       │   ├── repository/
│       │   ├── entity/
│       │   ├── dto/
│       │   ├── security/
│       │   ├── exception/
│       │   └── util/
│       └── resources/
│           ├── application.yml
│           └── db/migration/V1__init.sql
└── frontend/          ← Vite + React + TypeScript
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── api/
        ├── components/
        ├── pages/
        ├── layouts/
        ├── store/
        ├── hooks/
        ├── router/
        └── styles/
```

---

## User Roles Summary

| Role | Account State | Key Abilities |
|---|---|---|
| Guest | — | Browse/search jobs, register, login |
| Applicant | email verified (ACTIVE) | Apply with CV, track applications, save jobs, manage profile |
| Employer | admin-approved (ACTIVE) | Post/manage jobs, view applicants, download CVs, update status |
| Admin | pre-seeded | Approve employers, suspend users, delete jobs, view audit log, stats |

---

## Sprint Checklist

Mark items as the work progresses. `[ ]` = todo, `[x]` = done, `[~]` = in progress.

### Sprint 1 — Backend Foundation
- [ ] B1a: Spring Boot project init (Maven, pom.xml with all deps)
- [ ] B1b: `application.yml` (datasource, JWT, mail, file storage, CORS)
- [ ] B1c: Liquibase migration `V1__init.sql` (all 8 tables + indexes + refresh_tokens)
- [ ] B2a: JPA entities (User, ApplicantProfile, EmployerProfile, JobPost, Application, Category, SavedJob, EmailLog)
- [ ] B2b: JPA repositories (one per entity)
- [ ] B3a: JwtUtil (generate/validate access + refresh tokens)
- [ ] B3b: JwtAuthFilter (extract bearer, load UserDetails, set SecurityContext)
- [ ] B3c: SecurityConfig (permit public endpoints, role URL namespaces, disable CSRF for REST)
- [ ] B3d: LoginAttemptService (5 failures → 15min lockout, in-memory per email)
- [ ] B4a: POST /api/auth/register (applicant + employer)
- [ ] B4b: GET /api/auth/verify (email verification via token)
- [ ] B4c: POST /api/auth/login → JWT tokens
- [ ] B4d: POST /api/auth/refresh → new access token
- [ ] B4e: POST /api/auth/logout (revoke refresh token)
- [ ] B4f: POST /api/auth/forgot-password
- [ ] B4g: POST /api/auth/reset-password
- [ ] B9a: EmailService (JavaMailSender wrapper + email_logs writes)
- [ ] B9b: MailHog config in application.yml

### Sprint 2 — Core Backend Features
- [ ] B5a: GET /api/jobs (search + filters + pagination)
- [ ] B5b: GET /api/jobs/{id} (job detail)
- [ ] B5c: POST /api/jobs (employer: create)
- [ ] B5d: PUT /api/jobs/{id} (employer: edit own)
- [ ] B5e: PATCH /api/jobs/{id}/status (employer: open/close)
- [ ] B5f: GET /api/jobs/employer/mine (employer's own jobs)
- [ ] B5g: GET /api/jobs/{id}/applicants (employer: applicant list)
- [ ] B6a: POST /api/applications (applicant: submit with CV multipart)
- [ ] B6b: GET /api/applications/mine (applicant: history)
- [ ] B6c: DELETE /api/applications/{id} (applicant: withdraw)
- [ ] B6d: PATCH /api/applications/{id}/status (employer: update status)
- [ ] B6e: GET /api/applications/{id}/cv (employer: download CV)
- [ ] B7a: GET + PUT /api/applicant/profile
- [ ] B7b: POST /api/applicant/profile/cv
- [ ] B7c: GET + PUT /api/employer/profile
- [ ] B7d: POST /api/employer/profile/logo
- [ ] B10: POST /api/account/change-password
- [ ] B11a: POST + DELETE /api/saved-jobs/{jobId}
- [ ] B11b: GET /api/saved-jobs
- [ ] B12a: GET /api/categories (public)
- [ ] B12b: POST + PUT + PATCH /api/categories (admin)

### Sprint 3 — Admin Backend
- [ ] B8a: GET /api/admin/employers/pending
- [ ] B8b: PATCH /api/admin/employers/{id}/approve
- [ ] B8c: PATCH /api/admin/employers/{id}/reject
- [ ] B8d: GET /api/admin/users (search, filter)
- [ ] B8e: PATCH /api/admin/users/{id}/suspend + unsuspend
- [ ] B8f: GET /api/admin/jobs
- [ ] B8g: DELETE /api/admin/jobs/{id}
- [ ] B8h: GET /api/admin/stats
- [ ] B8i: GET /api/admin/users/export/csv
- [ ] B8j: GET /api/admin/audit (paginated, searchable)

### Sprint 4 — Frontend Foundation
- [ ] F1a: Vite project init (react-ts template)
- [ ] F1b: Install deps: react-router-dom, axios, zustand, react-hook-form, zod, @hookform/resolvers
- [ ] F1c: `vite.config.ts` with /api proxy to :8080
- [ ] F1d: `src/styles/tokens.css` (CSS custom properties)
- [ ] F1e: `src/styles/global.css` (reset, typography, base styles)
- [ ] F1f: Shared components: Button, FormField, Badge/StatusBadge, Card
- [ ] F1g: Shared components: Modal, Pagination, Toast, FileUpload, Spinner, EmptyState, SearchBar
- [ ] F2a: `src/api/client.ts` (axios instance + JWT interceptor + 401 refresh flow)
- [ ] F2b: `src/api/` modules (auth, jobs, applications, profile, admin, savedJobs, categories)
- [ ] F2c: `src/store/authStore.ts` (Zustand)
- [ ] F2d: `src/store/toastStore.ts` (Zustand)
- [ ] F2e: `src/router/AppRouter.tsx` (all 25 routes, ProtectedRoute, RoleRoute)
- [ ] F2f: Layouts: GuestLayout, ApplicantLayout, EmployerLayout, AdminLayout

### Sprint 5 — Auth UX
- [ ] F3b-1: Login page (field validation, lockout message, redirect param)
- [ ] F3b-2: Register page (2-step: role select → role-specific fields)
- [ ] F3b-3: ForgotPassword page
- [ ] F3b-4: ResetPassword page (validate token on mount)
- [ ] F3b-5: EmailVerification page (validate token on mount)

### Sprint 6 — Public Pages
- [ ] F3a-1: Home page (hero search, 6 recent jobs grid)
- [ ] F3a-2: JobListings page (filter sidebar, results, pagination)
- [ ] F3a-3: JobDetail page (full detail, apply modal, bookmark)

### Sprint 7 — Applicant UX
- [ ] F4a: ApplicantDashboard (stat cards, recent activity)
- [ ] F4b: MyApplications (table, status badges, withdraw flow)
- [ ] F4c: SavedJobs (card grid, quick-apply, remove)
- [ ] F4d: ApplicantProfile (edit fields, CV upload)
- [ ] F4e: AccountSettings (change password)

### Sprint 8 — Employer UX
- [ ] F5a: EmployerDashboard (stats, recent jobs, pending approval banner)
- [ ] F5b: MyJobPosts (table, open/close, pagination)
- [ ] F5c: PostJob (form with live char count, duplicate warning)
- [ ] F5d: EditJob (pre-populated form)
- [ ] F5e: JobApplicants (table, CV download, status update)
- [ ] F5f: CompanyProfile (description, logo upload, website URL)

### Sprint 9 — Admin UX
- [ ] F6a: AdminDashboard (metrics, activity, quick actions)
- [ ] F6b: PendingEmployers (approve/reject with reason modal)
- [ ] F6c: ManageUsers (search, filter, suspend/unsuspend, CSV export)
- [ ] F6d: ManageJobs (search, delete with archive modal)
- [ ] F6e: AuditLog (paginated, searchable)

### Sprint 10 — Polish & QA
- [ ] Error pages: 403, 404
- [ ] Loading skeletons on all data-fetching pages
- [ ] Accessibility audit (axe DevTools on Home, Login, JobDetail)
- [ ] Cross-browser smoke test (Chrome + Firefox)
- [ ] Backend unit tests (service layer ≥70% JaCoCo)
- [ ] Integration tests (Testcontainers)
- [ ] Manual smoke test: TC-001 to TC-076 from Test Plan

---

## Key Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Auth mechanism | JWT (httpOnly cookie) | Stateless but revocable; supports force-logout on suspend |
| Form library | react-hook-form + zod | Minimal re-renders, TypeScript-safe schemas |
| State management | Zustand | Lightweight, no boilerplate, sufficient for this scale |
| CSS approach | CSS custom properties + CSS modules | No runtime overhead, full control, minimalist |
| No UI component library | Hand-crafted components | Avoids heavy dependency, enforces consistent minimalist design |
| Pagination | 10 items/page (per SRS FR-25) | As specified |
| File upload dir | `{uploadDir}/cvs/` and `{uploadDir}/logos/` | Configurable via application.yml |

---

## Running the Project

### Backend
```bash
cd backend
# Start MySQL 8 and MailHog first
mvn spring-boot:run
# API available at http://localhost:8080
# MailHog web UI at http://localhost:8025
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# App available at http://localhost:5173
# /api calls proxied to :8080
```

### First-time setup
1. Create MySQL database: `CREATE DATABASE job_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
2. Liquibase runs migrations automatically on first start
3. Seed admin user: insert into users (email, password_hash, role, status) values ('admin@portal.com', '<bcrypt>', 'ADMIN', 'ACTIVE')
