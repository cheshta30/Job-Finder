# Job Search Portal (KT_JSP_016)

A full-stack job application portal with AI-assisted candidate evaluation. Employers post jobs and review applicants; job seekers search, apply, and track applications; admins govern the platform.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router v6, Zustand, React Hook Form + Zod, Axios |
| Backend | Java 17, Spring Boot 3.2, Spring Security (JWT), Spring Data JPA, Liquibase |
| Database | MySQL 8.0 |
| AI | Google Gemini API (`gemini-3.5-flash-lite`) |
| Email (dev) | MailHog (SMTP mock) |
| Infrastructure | Docker Compose |

---

## Project Structure

```
fsad 2/
├── docker-compose.yml          # MySQL + MailHog services
├── frontend/                   # React SPA
│   ├── index.html
│   ├── vite.config.ts
│   ├── package.json
│   └── src/
│       ├── main.tsx            # Entry point — mounts <App />
│       ├── App.tsx             # Root — wraps AppRouter + ToastContainer
│       ├── api/
│       │   ├── client.ts       # Axios instance with JWT interceptors & silent refresh
│       │   └── index.ts        # All API call functions grouped by domain
│       ├── store/
│       │   ├── authStore.ts    # Zustand persisted store — user, tokens, role
│       │   └── toastStore.ts   # Zustand ephemeral store — toast notifications
│       ├── router/
│       │   ├── AppRouter.tsx   # Route tree: public / applicant / employer / admin
│       │   └── ProtectedRoute.tsx  # Role-gated wrapper; redirects on mismatch
│       ├── layouts/
│       │   ├── GuestLayout.tsx     # Public pages — nav + <Outlet />
│       │   └── DashboardLayout.tsx # Role sidebars — Applicant / Employer / Admin
│       ├── pages/
│       │   ├── public/
│       │   │   ├── HomePage.tsx            # Landing — hero, public stats, job search
│       │   │   ├── JobListingsPage.tsx     # Paginated job search with filters
│       │   │   ├── JobDetailPage.tsx       # Single job + apply button
│       │   │   ├── LoginPage.tsx           # Email + password login
│       │   │   ├── RegisterPage.tsx        # Role-select registration form
│       │   │   ├── ForgotPasswordPage.tsx  # Sends reset email
│       │   │   ├── ResetPasswordPage.tsx   # Consumes reset token from URL
│       │   │   └── EmailVerificationPage.tsx  # Consumes verify token from URL
│       │   ├── applicant/
│       │   │   ├── ApplicantDashboard.tsx  # Stats cards + recent applications
│       │   │   ├── MyApplications.tsx      # Application list with status + withdraw
│       │   │   ├── SavedJobsPage.tsx       # Bookmarked jobs
│       │   │   └── ApplicantProfile.tsx    # Edit profile, upload CV
│       │   ├── employer/
│       │   │   ├── EmployerDashboard.tsx   # Job count, applicant count, activity
│       │   │   ├── MyJobPosts.tsx          # List own jobs with status controls
│       │   │   ├── PostJobPage.tsx         # Create a new job listing
│       │   │   ├── EditJobPage.tsx         # Edit existing job listing
│       │   │   ├── JobApplicants.tsx       # View applicants + AI evaluate button
│       │   │   └── CompanyProfile.tsx      # Edit company info, upload logo
│       │   ├── admin/
│       │   │   ├── AdminDashboard.tsx      # Platform-wide stats + AI insights
│       │   │   ├── ManageUsers.tsx         # Suspend / unsuspend users, export CSV
│       │   │   ├── PendingEmployers.tsx    # Approve / reject new employer accounts
│       │   │   ├── ManageJobs.tsx          # Delete any job post
│       │   │   └── AuditLogPage.tsx        # Filterable security / action audit log
│       │   ├── AccountSettings.tsx         # Change password (all roles)
│       │   ├── Error403.tsx
│       │   └── Error404.tsx
│       ├── components/
│       │   ├── AiHealthGauge.tsx   # Circular progress gauge for AI score
│       │   ├── AiIssueCard.tsx     # Displays an AI-identified gap/issue
│       │   ├── AiScoreCard.tsx     # Score card tile (skills, experience, comms)
│       │   ├── Button.tsx          # Shared button with variants
│       │   ├── ConfirmModal.tsx    # Reusable confirm dialog
│       │   ├── EmptyState.tsx      # Empty list placeholder
│       │   ├── FileUpload.tsx      # Drag-and-drop file input
│       │   ├── FormField.tsx       # Label + input + error message wrapper
│       │   ├── Pagination.tsx      # Page navigation controls
│       │   ├── Spinner.tsx         # Loading spinner
│       │   ├── StatusBadge.tsx     # Coloured pill for status enums
│       │   └── ToastContainer.tsx  # Renders toasts from toastStore
│       └── styles/
│           ├── global.css      # Base resets and body styles
│           └── tokens.css      # CSS custom properties (colours, spacing, etc.)
│
└── backend/
    ├── pom.xml                 # Maven — Spring Boot 3.2, JJWT, PDFBox, Liquibase
    └── src/main/
        ├── resources/
        │   ├── application.yml              # DB, JWT, mail, Gemini, CORS config
        │   └── db/migration/V1__init.sql   # Liquibase schema + seed data
        └── java/com/jsp/
            ├── JobPortalApplication.java   # Spring Boot entry point
            ├── config/
            │   └── SecurityConfig.java     # Spring Security — CORS, stateless JWT, role guards
            ├── security/
            │   ├── JwtUtil.java            # Generate / validate / parse JWT tokens
            │   └── JwtAuthFilter.java      # Servlet filter — extracts Bearer token per request
            ├── entity/                     # JPA entities (one per DB table)
            │   ├── User.java
            │   ├── ApplicantProfile.java
            │   ├── EmployerProfile.java
            │   ├── JobPost.java
            │   ├── Application.java
            │   ├── SavedJob.java / SavedJobId.java
            │   ├── Category.java
            │   ├── RefreshToken.java
            │   ├── AiEvaluation.java
            │   ├── EmailLog.java
            │   └── AuditLog.java
            ├── repository/                 # Spring Data JPA repositories (one per entity)
            ├── dto/
            │   ├── request/                # Inbound validated request bodies
            │   │   ├── RegisterRequest.java
            │   │   ├── LoginRequest.java
            │   │   ├── RefreshTokenRequest.java
            │   │   ├── JobRequest.java
            │   │   ├── ForgotPasswordRequest.java
            │   │   └── ResetPasswordRequest.java
            │   └── response/               # Outbound response shapes
            │       ├── LoginResponse.java
            │       ├── JobSummaryDto.java
            │       ├── JobDetailDto.java
            │       ├── JobSearchParams.java
            │       ├── ApplicationDto.java
            │       └── AiEvaluationDto.java
            ├── controller/                 # REST controllers (map HTTP → service)
            │   ├── AuthController.java         # /api/auth/**
            │   ├── JobController.java          # /api/jobs/**
            │   ├── ApplicationController.java  # /api/applications/**
            │   ├── ProfileController.java      # /api/applicant/profile, /api/employer/profile
            │   ├── SavedJobController.java     # /api/saved-jobs/**
            │   ├── CategoryController.java     # /api/categories
            │   ├── PublicController.java       # /api/public/stats
            │   ├── AdminController.java        # /api/admin/**
            │   ├── AccountController.java      # /api/account/change-password
            │   └── FileController.java         # /api/files/** (serve uploads)
            ├── service/                    # Business logic
            │   ├── AuthService.java            # Register, verify email, login, refresh, logout, password reset
            │   ├── JobService.java             # CRUD jobs, search, employer-scoped queries
            │   ├── ApplicationService.java     # Submit, withdraw, status updates
            │   ├── ProfileService.java         # Applicant & employer profile read/write, file uploads
            │   ├── AdminService.java           # User management, employer approval, audit log
            │   ├── PublicService.java          # Unauthenticated stats endpoint
            │   ├── EmailService.java           # Send transactional emails via SMTP + log to DB
            │   ├── LoginAttemptService.java    # In-memory brute-force lockout (5 failures / 15 min)
            │   ├── GeminiService.java          # HTTP client for Google Gemini REST API
            │   ├── AiEvaluationService.java    # PDF text extraction → Gemini prompt → persist score
            │   └── AiSearchService.java        # Natural-language job search via Gemini
            ├── exception/                  # Custom exceptions → HTTP status via GlobalExceptionHandler
            │   ├── GlobalExceptionHandler.java
            │   ├── BadRequestException.java    # 400
            │   ├── UnauthorizedException.java  # 401
            │   ├── ForbiddenException.java     # 403
            │   ├── NotFoundException.java      # 404
            │   ├── ConflictException.java      # 409
            │   └── AccountLockedException.java # 423
            └── util/
                └── FileStorageService.java     # Save uploaded files to /tmp/jobportal/uploads
```

---

## Database Schema

```
users ──< applicant_profiles   (1:1)
users ──< employer_profiles    (1:1)
employer_profiles ──< job_posts
users ──< applications ──> job_posts
users ──< saved_jobs    ──> job_posts
applications ──< ai_evaluations (1:1, cached)
users ──< refresh_tokens
audit_logs   (append-only)
email_logs   (append-only)
categories   (lookup table)
```

User `status`: `PENDING → ACTIVE → SUSPENDED/REJECTED/DELETED`  
Application `status`: `SUBMITTED → SHORTLISTED → INTERVIEW → OFFERED → REJECTED / WITHDRAWN`

Seed admin: **admin@portal.com** / **Admin@1234**  
Seed applicants: **bob@test.com**, **carol@test.com** (same password)  
Seed employers: **techcorp@demo.com**, **designco@demo.com**, **fingroup@demo.com**, **healthinc@demo.com**, **edutech@demo.com** (same password)

---

## Application Flow

### 1. Authentication Flow

```
RegisterPage ──POST /auth/register──> AuthService.register()
  → creates User (PENDING) + profile row
  → EmailService sends verification link
  → User clicks link → GET /auth/verify?token=...
  → User status set to ACTIVE

LoginPage ──POST /auth/login──> AuthService.login()
  → LoginAttemptService checks lockout (5 failures / 15 min window)
  → BCrypt password check
  → Issues accessToken (15 min JWT) + refreshToken (7 days, hashed in DB)
  → Response stored in Zustand authStore (persisted to localStorage)

Axios client.ts intercepts every request:
  → Injects Bearer token from authStore
  → On 401: calls /auth/refresh silently, retries original request
  → On refresh failure: logs user out, redirects to /login

Logout ──POST /auth/logout──> revokes refresh token in DB
```

### 2. Applicant Flow

```
Browse (unauthenticated):
  HomePage → JobListingsPage (filters: keyword, category, location, type, salary)
  → JobDetailPage (full description, company info, apply button)

After login (role = APPLICANT):
  ApplicantDashboard → stats: total applied, shortlisted, interviews
  ApplicantProfile   → edit name/headline/skills/location, upload CV (PDF)
  JobDetailPage      → Apply: POST /applications with CV file + cover letter
  MyApplications     → list own applications, withdraw any SUBMITTED one
  SavedJobsPage      → toggle save/unsave jobs, quick-apply from saved list
  AccountSettings    → change password
```

### 3. Employer Flow

```
Register as EMPLOYER → status = PENDING (requires Admin approval)

After approval (status = ACTIVE):
  EmployerDashboard  → jobs posted, total applicants, recent activity
  CompanyProfile     → edit company info, upload logo
  PostJobPage        → create job (title, description, category, type, salary, closing date)
  MyJobPosts         → list own jobs, toggle ACTIVE/CLOSED, delete
  EditJobPage        → edit any field on an existing job
  JobApplicants      → view all applicants for a job
    → Download CV button  → GET /applications/:id/cv (file download)
    → AI Evaluate button  → POST /jobs/:jobId/applicants/:appId/evaluate
        → AiEvaluationService extracts CV text (PDFBox)
        → Builds structured prompt with job description + CV text
        → Calls Gemini API → parses JSON response
        → Persists scores to ai_evaluations (cached; use ?force=true to re-run)
        → Returns: overallScore, skillsMatch, experienceMatch, communicationScore,
                   recommendation (STRONG_HIRE/HIRE/MAYBE/NO_HIRE), summary, strengths[], gaps[]
    → Update application status (SHORTLISTED / INTERVIEW / OFFERED / REJECTED)
  AccountSettings    → change password
```

### 4. Admin Flow

```
AdminDashboard  → platform stats (users, jobs, applications, pending employers)
                → AI Insights button → GET /admin/ai-insights (Gemini summary of platform activity)
PendingEmployers → approve (sets status=ACTIVE, records approved_at) or reject with reason
ManageUsers     → paginated user list, suspend/unsuspend any user, export CSV
ManageJobs      → paginated job list across all employers, delete any job
AuditLogPage    → filterable log of all system actions (login failures, job posts, resets, etc.)
```

### 5. AI Features

| Feature | Trigger | Gemini Prompt | Output |
|---|---|---|---|
| Candidate Evaluation | Employer clicks "AI Evaluate" | Job description + extracted CV text | Scores (0–100), recommendation, strengths, gaps |
| AI Job Search | Applicant types natural language query | User query + job metadata | Ranked list of matching jobs |
| Admin AI Insights | Admin clicks "AI Insights" | Platform stats summary | Narrative insights paragraph |

---

## API Endpoints Summary

| Prefix | Auth | Description |
|---|---|---|
| `POST /api/auth/**` | Public | Register, login, verify, refresh, logout, forgot/reset password |
| `GET /api/jobs` | Public | Search jobs with filters |
| `GET /api/jobs/:id` | Public | Job detail |
| `GET /api/categories` | Public | Category lookup list |
| `GET /api/public/stats` | Public | Platform-wide counts |
| `GET /api/files/logos/**` | Public | Serve employer logo files |
| `POST /api/jobs` | EMPLOYER | Create job |
| `PUT/PATCH /api/jobs/:id` | EMPLOYER | Edit / change status |
| `GET /api/jobs/employer/mine` | EMPLOYER | Own job posts |
| `GET /api/jobs/:id/applicants` | EMPLOYER | Applicants for a job |
| `POST /api/jobs/:id/applicants/:id/evaluate` | EMPLOYER | AI evaluate a candidate |
| `GET/PUT /api/employer/profile` | EMPLOYER | Company profile |
| `POST /api/employer/profile/logo` | EMPLOYER | Upload logo |
| `POST /api/applications` | APPLICANT | Submit application (multipart) |
| `GET /api/applications/mine` | APPLICANT | Own applications |
| `DELETE /api/applications/:id` | APPLICANT | Withdraw application |
| `PATCH /api/applications/:id/status` | EMPLOYER | Update application status |
| `GET /api/applications/:id/cv` | EMPLOYER | Download applicant CV |
| `GET/PUT /api/applicant/profile` | APPLICANT | Applicant profile |
| `POST /api/applicant/profile/cv` | APPLICANT | Upload CV |
| `POST/GET /api/saved-jobs/**` | APPLICANT | Toggle / list saved jobs |
| `GET /api/jobs/search/ai` | Authenticated | Natural-language job search |
| `GET /api/admin/stats` | ADMIN | Platform stats |
| `GET /api/admin/employers/pending` | ADMIN | Pending employer queue |
| `PATCH /api/admin/employers/:id/approve` | ADMIN | Approve employer |
| `PATCH /api/admin/employers/:id/reject` | ADMIN | Reject employer |
| `GET /api/admin/users` | ADMIN | All users paginated |
| `PATCH /api/admin/users/:id/suspend` | ADMIN | Suspend user |
| `PATCH /api/admin/users/:id/unsuspend` | ADMIN | Unsuspend user |
| `GET /api/admin/users/export/csv` | ADMIN | Download users CSV |
| `GET /api/admin/jobs` | ADMIN | All jobs paginated |
| `DELETE /api/admin/jobs/:id` | ADMIN | Delete any job |
| `GET /api/admin/audit` | ADMIN | Audit log |
| `GET /api/admin/ai-insights` | ADMIN | AI platform insights |
| `POST /api/account/change-password` | Authenticated | Change own password |

---

## Running Locally

### Prerequisites

- Java 17+
- Maven 3.9+
- Node.js 20+
- Docker Desktop

### 1. Start infrastructure

```bash
docker compose up -d
```

Starts MySQL on `3306` and MailHog SMTP on `1026` (web UI at `http://localhost:8026`).

### 2. Start the backend

```bash
cd backend
./mvnw spring-boot:run
```

Backend listens on `http://localhost:8080/api`. Liquibase runs schema migrations and seeds data on first start.

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend listens on `http://localhost:5173`. Vite proxies `/api` to the backend automatically.

### Environment variables (backend `application.yml`)

| Key | Default | Notes |
|---|---|---|
| `app.jwt.secret` | (set in yml) | 64-char hex secret — change in production |
| `app.jwt.access-token-expiry-ms` | `900000` (15 min) | |
| `app.jwt.refresh-token-expiry-ms` | `604800000` (7 days) | |
| `app.upload.base-dir` | `/tmp/jobportal/uploads` | Uploaded CV/logo storage |
| `app.frontend-url` | `http://localhost:5173` | Used in email links |
| `gemini.api-key` | (set in yml) | Google Gemini API key |
| `gemini.model` | `gemini-3.5-flash-lite` | |

---

## Security Notes

- Passwords hashed with BCrypt (cost 12).
- Access tokens are short-lived JWTs (15 min); refresh tokens are stored as SHA-256 hashes.
- `LoginAttemptService` locks an account after 5 failed login attempts within 15 minutes.
- All state-mutating admin/employer/applicant endpoints are role-gated at the Spring Security filter layer.
- File uploads are stored outside the web root; served via authenticated endpoints (CVs) or public endpoints (logos only).
- CORS is restricted to the configured `app.cors.allowed-origins`.
- All significant actions (login failures, job posts, employer approvals, password resets) are written to `audit_logs`.
# Job-Finder
