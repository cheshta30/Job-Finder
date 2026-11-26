# API Contracts
> All REST endpoints — request shapes, response shapes, auth requirements

Base URL: `http://localhost:8080/api`

---

## Authentication (`/auth`)

### POST /auth/register
**Auth:** None
```json
// Request (Applicant)
{
  "role": "APPLICANT",
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "Secret123"
}

// Request (Employer)
{
  "role": "EMPLOYER",
  "companyName": "Acme Corp",
  "registrationNumber": "IE123456",
  "email": "hr@acme.com",
  "password": "Secret123"
}

// Response 201
{
  "message": "Registration successful. Please check your email to verify your account."
}

// Response 400 (validation)
{
  "errors": {
    "email": "An account with this email address already exists.",
    "password": "Password must be at least 8 characters with one uppercase letter and one digit."
  }
}
```

### GET /auth/verify?token=…
**Auth:** None
```json
// Response 200
{ "message": "Email verified successfully. You may now log in." }

// Response 400
{ "message": "Verification link is invalid or has expired." }
```

### POST /auth/login
**Auth:** None
```json
// Request
{ "email": "jane@example.com", "password": "Secret123" }

// Response 200
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": {
    "id": 1,
    "email": "jane@example.com",
    "role": "APPLICANT",
    "firstName": "Jane",
    "lastName": "Doe"
  }
}

// Response 401
{ "message": "Invalid email or password." }

// Response 423 (locked)
{ "message": "Account temporarily locked due to multiple failed attempts. Try again in 15 minutes." }

// Response 403 (not verified)
{ "message": "Please verify your email address before logging in." }

// Response 403 (pending employer)
{ "message": "Your account is pending administrator approval." }

// Response 403 (suspended)
{ "message": "Your account has been suspended. Contact support." }
```

### POST /auth/refresh
**Auth:** None (uses refresh token)
```json
// Request
{ "refreshToken": "eyJhbGc..." }

// Response 200
{ "accessToken": "eyJhbGc..." }

// Response 401
{ "message": "Refresh token is invalid or expired." }
```

### POST /auth/logout
**Auth:** Bearer token
```json
// Request
{ "refreshToken": "eyJhbGc..." }

// Response 200
{ "message": "Logged out successfully." }
```

### POST /auth/forgot-password
**Auth:** None
```json
// Request
{ "email": "jane@example.com" }

// Response 200 (always — no account existence revelation)
{ "message": "If an account exists with this email, you will receive a reset link shortly." }
```

### POST /auth/reset-password
**Auth:** None
```json
// Request
{ "token": "eyJhbGc...", "newPassword": "NewPass123", "confirmPassword": "NewPass123" }

// Response 200
{ "message": "Password reset successfully. You may now log in." }

// Response 400
{ "message": "Reset link is invalid or has expired." }
```

---

## Jobs (`/jobs`)

### GET /jobs
**Auth:** None (public)
**Query params:**
| Param | Type | Description |
|---|---|---|
| `keyword` | string | Case-insensitive search on title + description |
| `category` | string | Exact category match |
| `location` | string | Partial case-insensitive match |
| `jobType` | string | FULL_TIME, PART_TIME, CONTRACT, INTERNSHIP |
| `minSalary` | number | (future — currently not filtered in backend) |
| `page` | int | 0-based, default 0 |
| `size` | int | default 10 |

```json
// Response 200
{
  "content": [
    {
      "jobId": 1,
      "title": "Java Developer",
      "companyName": "Acme Corp",
      "companyLogoUrl": "/api/files/logos/5/logo.png",
      "location": "Dublin",
      "jobType": "FULL_TIME",
      "salaryRange": "€40k–€50k",
      "category": "Information Technology",
      "closingDate": "2026-12-31",
      "postedAt": "2026-11-01T10:00:00Z"
    }
  ],
  "totalElements": 48,
  "totalPages": 5,
  "page": 0,
  "size": 10
}
```

### GET /jobs/{id}
**Auth:** None (public)
```json
// Response 200
{
  "jobId": 1,
  "title": "Java Developer",
  "description": "Full job description in plain text...",
  "companyName": "Acme Corp",
  "companyLogoUrl": "/api/files/logos/5/logo.png",
  "companyDescription": "A leading technology company...",
  "websiteUrl": "https://acme.com",
  "location": "Dublin",
  "jobType": "FULL_TIME",
  "salaryRange": "€40k–€50k",
  "category": "Information Technology",
  "closingDate": "2026-12-31",
  "postedAt": "2026-11-01T10:00:00Z",
  "status": "ACTIVE",
  "applicationCount": 12
}

// Response 404
{ "message": "Job not found." }
```

### POST /jobs
**Auth:** EMPLOYER (approved)
```json
// Request
{
  "title": "Java Developer",
  "description": "We are looking for...",
  "category": "Information Technology",
  "location": "Dublin",
  "jobType": "FULL_TIME",
  "salaryRange": "€40k–€50k",
  "closingDate": "2026-12-31"
}

// Response 201
{ "jobId": 42, "message": "Job posted successfully." }

// Response 409 (duplicate warning — employer can re-POST with forceCreate=true)
{
  "warning": true,
  "message": "You posted a similar job 'Java Developer in Dublin' 3 days ago.",
  "existingJobId": 38
}

// Response 400 (validation)
{ "errors": { "title": "Title is required.", "description": "Description must be at least 50 characters." } }
```

### PUT /jobs/{id}
**Auth:** EMPLOYER (owner of this job)
```json
// Request: same shape as POST /jobs (all fields optional — only provided fields updated)
// Response 200
{ "message": "Job updated successfully." }

// Response 403
{ "message": "You do not have permission to edit this job." }
```

### PATCH /jobs/{id}/status
**Auth:** EMPLOYER (owner)
```json
// Request
{ "status": "CLOSED" }  // or "ACTIVE" to reopen

// Response 200
{ "jobId": 42, "status": "CLOSED", "message": "Job status updated." }
```

### GET /jobs/employer/mine
**Auth:** EMPLOYER
**Query params:** `page`, `size`, `status`
```json
// Response 200
{
  "content": [
    {
      "jobId": 1,
      "title": "Java Developer",
      "status": "ACTIVE",
      "applicationCount": 12,
      "closingDate": "2026-12-31",
      "postedAt": "2026-11-01T10:00:00Z"
    }
  ],
  "totalElements": 5,
  "totalPages": 1,
  "page": 0,
  "size": 10
}
```

### GET /jobs/{id}/applicants
**Auth:** EMPLOYER (owner)
**Query params:** `page`, `size`, `name` (search), `status`
```json
// Response 200
{
  "content": [
    {
      "applicationId": 10,
      "applicantName": "Jane Doe",
      "applicantEmail": "jane@example.com",
      "appliedAt": "2026-11-10T14:00:00Z",
      "status": "SUBMITTED",
      "coverLetterSnippet": "Dear Hiring Manager..."
    }
  ],
  "totalElements": 12,
  "totalPages": 2,
  "page": 0,
  "size": 10
}
```

---

## Applications (`/applications`)

### POST /applications
**Auth:** APPLICANT
**Content-Type:** `multipart/form-data`
| Field | Type | Required | Notes |
|---|---|---|---|
| `jobId` | Long | Yes | |
| `coverLetter` | String | No | Plain text |
| `cvFile` | File | Yes | PDF ≤5MB |

```json
// Response 201
{
  "applicationId": 42,
  "referenceNumber": "APP-2026-00042",
  "message": "Application submitted successfully."
}

// Response 400 (no CV)
{ "errors": { "cvFile": "A CV file is required." } }

// Response 400 (wrong type)
{ "message": "CV must be a PDF file." }

// Response 400 (too large)
{ "message": "CV file must not exceed 5 MB." }

// Response 409 (duplicate)
{ "message": "You have already applied for this position." }
```

### GET /applications/mine
**Auth:** APPLICANT
**Query params:** `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "applicationId": 10,
      "jobId": 1,
      "jobTitle": "Java Developer",
      "companyName": "Acme Corp",
      "appliedAt": "2026-11-10T14:00:00Z",
      "status": "SHORTLISTED"
    }
  ],
  "totalElements": 8,
  "totalPages": 1,
  "page": 0,
  "size": 10
}
```

### DELETE /applications/{id}
**Auth:** APPLICANT (owner, status must be SUBMITTED)
```json
// Response 200
{ "message": "Application withdrawn successfully." }

// Response 400
{ "message": "Only applications with status SUBMITTED can be withdrawn." }

// Response 403
{ "message": "You do not have permission to withdraw this application." }
```

### PATCH /applications/{id}/status
**Auth:** EMPLOYER (owner of the job)
```json
// Request
{ "status": "SHORTLISTED" }  // SHORTLISTED | INTERVIEW | OFFERED | REJECTED

// Response 200
{ "applicationId": 10, "status": "SHORTLISTED", "message": "Status updated. Applicant has been notified." }

// Response 403
{ "message": "You do not have permission to update this application." }
```

### GET /applications/{id}/cv
**Auth:** EMPLOYER (owner of the job)
```
// Response 200
Content-Type: application/pdf
Content-Disposition: attachment; filename="cv_jane_doe.pdf"
<binary PDF data>

// Response 403
{ "message": "You do not have permission to download this CV." }
```

---

## Saved Jobs (`/saved-jobs`)

### POST /saved-jobs/{jobId}
**Auth:** APPLICANT
```json
// Response 200 (toggled — saved if was unsaved, unsaved if was saved)
{ "saved": true, "message": "Job saved." }
{ "saved": false, "message": "Job removed from saved jobs." }
```

### GET /saved-jobs
**Auth:** APPLICANT
**Query params:** `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "jobId": 1,
      "title": "Java Developer",
      "companyName": "Acme Corp",
      "location": "Dublin",
      "jobType": "FULL_TIME",
      "savedAt": "2026-11-15T10:00:00Z",
      "status": "ACTIVE"
    }
  ],
  "totalElements": 5,
  "totalPages": 1,
  "page": 0,
  "size": 10
}
```

---

## Profiles

### GET /applicant/profile
**Auth:** APPLICANT
```json
// Response 200
{
  "userId": 1,
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "headline": "Senior Java Developer",
  "summary": "10 years experience...",
  "skills": ["Java", "Spring Boot", "React"],
  "phone": "+353 87 123 4567",
  "location": "Dublin",
  "hasCv": true,
  "cvFileName": "resume.pdf",
  "cvUploadedAt": "2026-11-10T14:00:00Z"
}
```

### PUT /applicant/profile
**Auth:** APPLICANT
```json
// Request
{
  "headline": "Senior Java Developer",
  "summary": "10 years experience...",
  "skills": ["Java", "Spring Boot", "React"],
  "phone": "+353 87 123 4567",
  "location": "Dublin"
}
// Response 200
{ "message": "Profile updated successfully." }
```

### POST /applicant/profile/cv
**Auth:** APPLICANT
**Content-Type:** `multipart/form-data`
| Field | Type | Notes |
|---|---|---|
| `cvFile` | File | PDF ≤5MB |

```json
// Response 200
{ "message": "CV uploaded successfully." }
// Response 400
{ "message": "CV must be a PDF file." }
```

### GET /employer/profile
**Auth:** EMPLOYER
```json
// Response 200
{
  "employerId": 5,
  "companyName": "Acme Corp",
  "companyDescription": "A leading technology company...",
  "logoUrl": "/api/files/logos/5/logo.png",
  "websiteUrl": "https://acme.com",
  "registrationNumber": "IE123456",
  "approvedAt": "2026-11-02T09:00:00Z"
}
```

### PUT /employer/profile
**Auth:** EMPLOYER
```json
// Request
{
  "companyDescription": "A leading technology company...",
  "websiteUrl": "https://acme.com"
}
// Response 200
{ "message": "Company profile updated successfully." }
```

### POST /employer/profile/logo
**Auth:** EMPLOYER
**Content-Type:** `multipart/form-data`
```json
// Response 200
{ "logoUrl": "/api/files/logos/5/logo.png", "message": "Logo uploaded successfully." }
// Response 400
{ "message": "Logo must be an image file (jpg, png, gif) under 2 MB." }
```

---

## Account Settings (`/account`)

### POST /account/change-password
**Auth:** Authenticated (any role)
```json
// Request
{
  "currentPassword": "Secret123",
  "newPassword": "NewSecret456",
  "confirmPassword": "NewSecret456"
}

// Response 200
{ "message": "Password changed. Please log in again." }

// Response 400
{ "errors": { "currentPassword": "Current password is incorrect." } }
```

---

## Categories (`/categories`)

### GET /categories
**Auth:** None (public)
```json
// Response 200
[
  { "categoryId": 1, "name": "Information Technology" },
  { "categoryId": 2, "name": "Engineering" }
]
```

### POST /categories
**Auth:** ADMIN
```json
// Request
{ "name": "Data Science", "description": "Data analysis and ML roles" }
// Response 201
{ "categoryId": 11, "name": "Data Science" }
```

### PUT /categories/{id}
**Auth:** ADMIN
```json
// Request
{ "name": "Data Science & Analytics" }
// Response 200
{ "message": "Category updated." }
```

### PATCH /categories/{id}/deactivate
**Auth:** ADMIN
```json
// Response 200
{ "message": "Category deactivated. It will no longer appear in job posting forms." }
```

---

## Admin (`/admin`)

### GET /admin/stats
**Auth:** ADMIN
```json
// Response 200
{
  "totalUsers": 234,
  "usersByRole": {
    "APPLICANT": 200,
    "EMPLOYER": 33,
    "ADMIN": 1
  },
  "activeJobs": 48,
  "applicationsThisMonth": 127,
  "newRegistrationsThisWeek": 15,
  "pendingEmployerApprovals": 3
}
```

### GET /admin/employers/pending
**Auth:** ADMIN
**Query params:** `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "userId": 10,
      "employerId": 5,
      "companyName": "Acme Corp",
      "registrationNumber": "IE123456",
      "email": "hr@acme.com",
      "registeredAt": "2026-11-10T09:00:00Z"
    }
  ],
  "totalElements": 3,
  "totalPages": 1,
  "page": 0,
  "size": 10
}
```

### PATCH /admin/employers/{userId}/approve
**Auth:** ADMIN
```json
// Response 200
{ "message": "Employer approved. Notification email sent." }
```

### PATCH /admin/employers/{userId}/reject
**Auth:** ADMIN
```json
// Request
{ "reason": "Could not verify company registration number." }
// Response 200
{ "message": "Employer rejected. Rejection email sent with reason." }
// Response 400
{ "errors": { "reason": "Rejection reason is required." } }
```

### GET /admin/users
**Auth:** ADMIN
**Query params:** `search` (name/email), `role`, `status`, `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "userId": 1,
      "firstName": "Jane",
      "lastName": "Doe",
      "email": "jane@example.com",
      "role": "APPLICANT",
      "status": "ACTIVE",
      "createdAt": "2026-11-01T08:00:00Z"
    }
  ],
  "totalElements": 234,
  "totalPages": 24,
  "page": 0,
  "size": 10
}
```

### PATCH /admin/users/{userId}/suspend
**Auth:** ADMIN
```json
// Response 200
{ "message": "User account suspended." }
```

### PATCH /admin/users/{userId}/unsuspend
**Auth:** ADMIN
```json
// Response 200
{ "message": "User account unsuspended." }
```

### GET /admin/users/export/csv
**Auth:** ADMIN
```
// Response 200
Content-Type: text/csv
Content-Disposition: attachment; filename="users_2026-11-20.csv"

ID,First Name,Last Name,Email,Role,Status,Registered
1,Jane,Doe,jane@example.com,APPLICANT,ACTIVE,2026-11-01
...
```

### GET /admin/jobs
**Auth:** ADMIN
**Query params:** `search`, `status`, `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "jobId": 1,
      "title": "Java Developer",
      "companyName": "Acme Corp",
      "category": "Information Technology",
      "status": "ACTIVE",
      "applicationCount": 12,
      "postedAt": "2026-11-01T10:00:00Z"
    }
  ],
  "totalElements": 48,
  "totalPages": 5,
  "page": 0,
  "size": 10
}
```

### DELETE /admin/jobs/{jobId}
**Auth:** ADMIN
```json
// Response 200
{ "message": "Job deleted. 12 associated applications have been archived." }
```

### GET /admin/audit
**Auth:** ADMIN
**Query params:** `search` (actor/action/target), `page`, `size`
```json
// Response 200
{
  "content": [
    {
      "logId": 1,
      "actorEmail": "admin@portal.com",
      "action": "EMPLOYER_APPROVED",
      "targetType": "EMPLOYER",
      "targetId": 5,
      "details": "Approved Acme Corp",
      "createdAt": "2026-11-20T10:32:00Z"
    }
  ],
  "totalElements": 500,
  "totalPages": 50,
  "page": 0,
  "size": 10
}
```

---

## File Serving

### GET /files/logos/{employerId}/{filename}
**Auth:** None (public — logos shown on job posts)
Streams image file.

### GET /files/cvs/{userId}/{filename}
**Auth:** EMPLOYER (must own a job this user applied to) or APPLICANT (own CV)
Streams PDF file.

---

## Error Response Format

All errors return:
```json
{
  "message": "Human-readable error description",
  "status": 400
}
```

Validation errors return:
```json
{
  "errors": {
    "fieldName": "Error message for this field",
    "anotherField": "Error message"
  }
}
```

---

## HTTP Status Codes Used

| Code | Meaning | When |
|---|---|---|
| 200 | OK | Successful GET, PUT, PATCH, DELETE |
| 201 | Created | Successful POST (new resource) |
| 400 | Bad Request | Validation failure, bad input |
| 401 | Unauthorized | Missing or invalid token |
| 403 | Forbidden | Valid token but wrong role or ownership |
| 404 | Not Found | Resource does not exist |
| 409 | Conflict | Duplicate application, duplicate email, duplicate job warning |
| 423 | Locked | Account locked after too many failed logins |
| 500 | Server Error | Unexpected errors (logged server-side) |
