# UX Flows & Screen Wireframe Notes
> Source: KT_JSP_016-UI | All 26 screens | 4 user roles

---

## Navigation Hierarchy

```
PUBLIC
  /                      Home
  /jobs                  Job Listings
  /jobs/:id              Job Detail
  /login                 Login
  /register              Register (2-step)
  /forgot-password       Forgot Password
  /reset-password        Reset Password (token param)
  /verify                Email Verification (token param)

APPLICANT (authenticated, role=APPLICANT, status=ACTIVE)
  /applicant/dashboard   Dashboard
  /applicant/applications  My Applications
  /applicant/saved-jobs  Saved Jobs
  /applicant/profile     Applicant Profile
  /account/settings      Account Settings

EMPLOYER (authenticated, role=EMPLOYER, status=ACTIVE)
  /employer/dashboard    Dashboard
  /employer/jobs         My Job Posts
  /employer/jobs/new     Post a Job
  /employer/jobs/:id/edit  Edit Job
  /employer/jobs/:id/applicants  Applicants for Job
  /employer/profile      Company Profile
  /account/settings      Account Settings

ADMIN (authenticated, role=ADMIN)
  /admin/dashboard       Admin Dashboard
  /admin/users           Manage Users
  /admin/employers/pending  Pending Employers
  /admin/jobs            Manage Jobs
  /admin/audit           Audit Log

ERRORS
  /error/403             Access Denied
  *                      404 Not Found
```

---

## Layout Shells

### GuestLayout
```
┌─ NAV (sticky top, height 64px) ─────────────────────────────┐
│  [JSP Logo]        Browse Jobs                 Register Login│
└─────────────────────────────────────────────────────────────┘
┌─ <main id="main-content"> ──────────────────────────────────┐
│  <Outlet />                                                 │
└─────────────────────────────────────────────────────────────┘
┌─ FOOTER ────────────────────────────────────────────────────┐
│  © 2026 Job Search Portal                                   │
└─────────────────────────────────────────────────────────────┘
```
Nav right side when authenticated: show user name + role badge + Logout.
When unauthenticated: Register, Login.

### ApplicantLayout
```
┌─ NAV ───────────────────────────────────────────────────────┐
│  [Logo]                               Jane Doe [APPLICANT] ▾│
│                                       (dropdown: Profile, Logout)
└─────────────────────────────────────────────────────────────┘
┌─ SIDEBAR (240px) ──────┬─ <main> ───────────────────────────┐
│  Dashboard             │  <Outlet />                        │
│  My Applications       │                                    │
│  Saved Jobs            │                                    │
│  My Profile            │                                    │
│  Account Settings      │                                    │
└────────────────────────┴────────────────────────────────────┘
```

### EmployerLayout
Sidebar links: Dashboard | My Job Posts | Company Profile | Account Settings

### AdminLayout
Sidebar links: Dashboard | Manage Users | Pending Employers | Manage Jobs | Audit Log
Badge on "Pending Employers" if count > 0.

---

## Flow 1: Guest → Register → Verify → Login → Dashboard

```
/ (Home)
  │
  │ Click "Register"
  ▼
/register  Step 1: role selection
  │
  │ Click "Applicant" card
  ▼
/register  Step 2: form (firstName, lastName, email, password, confirmPassword)
  │
  │ Submit → POST /api/auth/register → 201
  ▼
Success screen: "Check your email…"
  │
  │ User clicks email link
  ▼
/verify?token=…  → GET /api/auth/verify → 200
  │
  │ "Your email is verified. Log in."
  │ Click [Log In] button
  ▼
/login
  │
  │ Submit → POST /api/auth/login → 200
  ▼
/applicant/dashboard  (or /employer/dashboard for employer)
```

---

## Flow 2: Forgot Password → Reset

```
/login
  │ Click "Forgot password?"
  ▼
/forgot-password
  │ Enter email → POST /api/auth/forgot-password
  ▼
"If an account exists, you will receive a reset link."
  │ User clicks email link
  ▼
/reset-password?token=…
  │ On mount: validate token (GET /api/auth/validate-reset-token?token=…)
  │
  ├─ Invalid/expired → show error + "Request a new link" → /forgot-password
  │
  └─ Valid → show form
        │ Submit new password → POST /api/auth/reset-password
        ▼
     "Password reset successfully." + [Go to Login]
```

---

## Flow 3: Applicant Job Application

```
/jobs  (search, filter)
  │ Click job card
  ▼
/jobs/:id
  │ Click [Apply Now]
  ▼
Application Modal opens
  ├─ FileUpload: drag/drop or click → select PDF CV
  │   ├─ Client validation: type=PDF, size≤5MB
  │   └─ Shows: filename, size; error if invalid
  ├─ Textarea: cover letter (optional)
  │
  │ Click [Submit Application]
  │   → POST /api/applications (multipart)
  │
  ├─ Success: modal closes, toast "Application submitted!", API sends 2 emails
  ├─ 409: "You have already applied for this position."
  └─ 400: show inline validation errors in modal

/jobs/:id  (Apply button now shows "Applied [Submitted]")
```

---

## Flow 4: Applicant Withdraw Application

```
/applicant/applications
  │ Row with status = SUBMITTED shows [Withdraw] button
  │ Row with any other status: [Withdraw] button disabled/hidden
  │
  │ Click [Withdraw]
  ▼
Confirmation modal:
  "Are you sure you want to withdraw your application for 'Java Developer'?
   This cannot be undone."
  [Cancel]  [Withdraw Application]
  │
  │ Confirm → DELETE /api/applications/:id
  ▼
Row status updates to WITHDRAWN, toast "Application withdrawn"
Employer receives email notification
```

---

## Flow 5: Employer Post a Job

```
/employer/dashboard
  │ Click [+ Post a New Job]
  ▼
/employer/jobs/new
  │ Fill form: title*, description* (live char count), category, location,
  │            jobType, salaryRange, closingDate
  │
  │ Click [Publish Now]
  │   → POST /api/jobs
  │
  ├─ 201: redirect to /employer/jobs with toast "Job posted successfully!"
  │        Job immediately visible in public search
  │
  ├─ 409 (duplicate warning):
  │   Show warning toast/banner: "Similar job posted 3 days ago."
  │   Show [Post Anyway] button → re-POST with forceCreate=true
  │
  └─ 400: show inline validation errors
```

---

## Flow 6: Employer Update Application Status

```
/employer/jobs/:id/applicants
  │ Table row shows: Name | Date | Status badge | [Download CV] | [dropdown] [Update]
  │
  │ Select new status from dropdown (SHORTLISTED / INTERVIEW / OFFERED / REJECTED)
  │ Click [Update]
  │   → PATCH /api/applications/:id/status
  │
  ├─ 200: status badge updates in row, toast "Status updated. Applicant notified."
  │        Applicant receives email (FR-63)
  │
  └─ 403: toast "You can only update applications for your own jobs."
```

---

## Flow 7: Admin Approve/Reject Employer

```
/admin/dashboard
  │ Metrics card: "Pending Approvals [3]" (red badge)
  │ Click [Pending Employers] quick action card
  ▼
/admin/employers/pending
  │ List: Company Name | Email | Reg No. | Registered | [Approve] [Reject]
  │
  ├─ Click [Approve]
  │   → PATCH /api/admin/employers/:userId/approve
  │   Row disappears, toast "Employer approved", email sent to employer
  │
  └─ Click [Reject]
      ▼
     Modal: "Reject Employer: Acme Corp"
       Reason (required textarea)
       [Cancel]  [Confirm Rejection]
       │
       │ PATCH /api/admin/employers/:userId/reject { reason: "..." }
       ▼
     Row disappears, toast "Employer rejected", email sent with reason
```

---

## Flow 8: Admin Suspend User

```
/admin/users
  │ Table: ID | Name | Email | Role | Status | Registered | Actions
  │ Active user row: [Suspend] button
  │ Suspended user row: [Unsuspend] button
  │
  │ Click [Suspend]
  ▼
Confirmation modal:
  "Suspend Jane Doe's account?
   They will immediately be unable to log in."
  [Cancel]  [Confirm Suspend]
  │
  │ PATCH /api/admin/users/:userId/suspend
  ▼
Status badge updates to [Suspended], toast "Account suspended"
```

---

## Flow 9: Admin Delete Job

```
/admin/jobs
  │ Row: Title | Employer | Status | Apps | Posted | [Delete]
  │
  │ Click [Delete]
  ▼
Confirmation modal:
  "Permanently delete 'Java Developer' by Acme Corp?
   12 associated applications will be archived as CANCELLED.
   This action cannot be undone."
  [Cancel]  [Delete Job]
  │
  │ DELETE /api/admin/jobs/:jobId
  ▼
Row removed from table, toast "Job deleted. 12 applications archived."
```

---

## Component UX Details

### StatusBadge
| Status | Color | Label |
|---|---|---|
| SUBMITTED | Blue (#0891B2) | Submitted |
| SHORTLISTED | Purple (#7C3AED) | Shortlisted |
| INTERVIEW | Amber (#D97706) | Interview |
| OFFERED | Green (#16A34A) | Offered |
| REJECTED | Red (#DC2626) | Rejected |
| WITHDRAWN | Gray (#6B7280) | Withdrawn |
| CANCELLED | Gray (#6B7280) | Cancelled |
| ACTIVE | Green (#16A34A) | Active |
| CLOSED | Gray (#6B7280) | Closed |
| PENDING | Amber (#D97706) | Pending Approval |
| SUSPENDED | Red (#DC2626) | Suspended |

All badges: rounded-full pill, 12px font, 4px 8px padding, light background + dark text at sufficient contrast.

### Modal Confirmation Pattern
Used for: suspend user, delete job, reject employer, withdraw application, delete account.

```
┌─ Modal (max-width 480px, centered) ─────────────────────────┐
│  [× close]                                                  │
│                                                             │
│  h2: [Action] [Subject]?                                    │
│                                                             │
│  <Descriptive consequence text>                             │
│                                                             │
│  [Cancel (ghost)]         [Confirm (danger or primary) →]  │
└─────────────────────────────────────────────────────────────┘
```
- Confirm button shows Spinner while request in-flight
- Both buttons disabled during request
- Escape key and overlay click = Cancel

### Employer Pending Approval Banner
Shown at top of EmployerDashboard when user.status === 'PENDING':
```
┌─ Warning Banner ─────────────────────────────────────────────┐
│  Your account is pending administrator approval.             │
│  You will receive an email once your account has been        │
│  reviewed. You cannot post jobs until then.                  │
└─────────────────────────────────────────────────────────────┘
```
Yellow background (`var(--warning-light)`), amber border-left, no close button.

### "Login to Apply" State
On `/jobs/:id` for a Guest user:
- Apply Now button text: "Login to Apply"
- Click → `navigate('/login?redirect=/jobs/42')`
- After login, redirect back to job detail page

### Bookmark Toggle
On `/jobs/:id`:
- Outline BookmarkIcon for unsaved jobs
- Filled BookmarkIcon for saved jobs
- Visible only to authenticated Applicants
- Click → POST /api/saved-jobs/:jobId (toggle)
- Optimistic UI update (instant visual response)

### Skills Tag Input
On `/applicant/profile`:
- Text input at bottom of tag list
- Press Enter or comma to add tag
- × button on each tag to remove
- Max 20 skills recommended (soft limit)
- Tags stored as comma-separated string in DB for v1

### Live Character Count
On Post Job form (`description` field):
```
[Description textarea]
                        150 / 2000 characters
```
Color: gray normally, amber warning at 1800, red at 2000 (max enforced by maxLength).

### Duplicate Job Warning
After POST /api/jobs returns 409:
```
┌─ Warning ───────────────────────────────────────────────────┐
│  You recently posted a similar job: "Java Developer in      │
│  Dublin" (3 days ago).                                      │
│                                                             │
│  Would you like to post it again?                           │
│                            [Cancel]  [Post Anyway →]       │
└─────────────────────────────────────────────────────────────┘
```

---

## Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|---|---|---|
| Mobile | <768px | Single column; sidebar becomes bottom nav or hamburger menu; filter sidebar collapses to modal sheet |
| Tablet | 768–1024px | Two column; sidebar nav appears |
| Desktop | >1024px | Full layout as described in wireframes |

Key mobile adaptations:
- Job Listings: filters become collapsible accordion at top (no sidebar)
- Job Detail: Apply button full-width, employer card below description
- Tables: horizontal scroll or card-view stacking
- Sidebar nav: collapses to icon-only or hamburger drawer

---

## Loading & Error States Per Page

| Page | Loading | Empty State | Error State |
|---|---|---|---|
| JobListings | 5 skeleton cards | "No jobs found. Try different keywords." | "Failed to load jobs. Try again." |
| MyApplications | 5 skeleton rows | "No applications yet. Start searching." | "Failed to load applications." |
| SavedJobs | Card skeletons | "No saved jobs yet. Browse jobs to save them." | "Failed to load saved jobs." |
| JobApplicants | 5 skeleton rows | "No applications for this job yet." | "Failed to load applicants." |
| AdminDashboard | Skeleton stat cards | — | "Failed to load stats." |
| PendingEmployers | 3 skeleton rows | "No pending employer registrations." | "Failed to load." |
| ManageUsers | 5 skeleton rows | "No users match your search." | "Failed to load users." |
| ManageJobs | 5 skeleton rows | "No jobs match your search." | "Failed to load jobs." |
| AuditLog | 5 skeleton rows | "No audit log entries." | "Failed to load audit log." |

---

## Email Template Content

### Registration Welcome + Verification (FR-60)
```
Subject: Welcome to Job Search Portal — please verify your email

Hi [Name],

Welcome to the Job Search Portal!

Please verify your email address by clicking the link below:
[Verify Email Address]  ← {frontendUrl}/verify?token=…

This link will expire in 24 hours.

If you did not create this account, please ignore this email.

The Job Search Portal Team
```

### Application Confirmation — Applicant (FR-61)
```
Subject: Application received: [Job Title]

Hi [Name],

Your application has been received successfully.

Job Title:   [Job Title]
Company:     [Company Name]
Reference:   APP-2026-XXXXX
Applied At:  [Date]

You can track your application status at:
{frontendUrl}/applicant/applications

Good luck!
```

### New Application Alert — Employer (FR-62)
```
Subject: New application for [Job Title]

Hi [Company Name],

You have a new application for your job posting.

Job:         [Job Title]
Applicant:   [Applicant Full Name]
Submitted:   [Date]

Review this application:
{frontendUrl}/employer/jobs/[jobId]/applicants
```

### Status Change Notification — Applicant (FR-63)
```
Subject: Your application status has been updated

Hi [Name],

The status of your application has been updated.

Job Title:  [Job Title]
Company:    [Company Name]
New Status: [STATUS]

What's next:
- Shortlisted: The employer is reviewing your profile.
- Interview:   Expect to be contacted to schedule an interview.
- Offered:     Congratulations! The employer will be in touch.
- Rejected:    Thank you for applying. Keep applying!

View your applications:
{frontendUrl}/applicant/applications
```

### Password Reset (FR-64)
```
Subject: Reset your password

Hi,

You requested a password reset for your Job Search Portal account.

[Reset Password]  ← {frontendUrl}/reset-password?token=…

This link will expire in 1 hour. If you did not request this, ignore this email.
```

### Employer Approved (FR-50)
```
Subject: Your account has been approved

Hi [Company Name],

Your employer account has been approved. You can now post jobs.

[Log In Now]  ← {frontendUrl}/login
```

### Employer Rejected (FR-50)
```
Subject: Account registration outcome

Hi [Company Name],

We were unable to approve your employer account.

Reason: [rejection reason]

If you believe this is an error, please contact us.
```

### Withdrawal Notification — Employer (FR-32)
```
Subject: Application withdrawn: [Job Title]

Hi [Company Name],

An applicant has withdrawn their application.

Job:       [Job Title]
Applicant: [Applicant Full Name]
Withdrawn: [Date]
```
