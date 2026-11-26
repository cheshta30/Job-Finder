# Frontend Implementation Plan
> Vite + React 18 + TypeScript | Minimalist Design

---

## Project Setup

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install react-router-dom@6 axios zustand react-hook-form zod @hookform/resolvers
npm install -D @types/node
```

### vite.config.ts
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})
```

---

## Design System (Minimalist)

### src/styles/tokens.css
```css
:root {
  /* Backgrounds */
  --bg:            #FAFAFA;
  --surface:       #FFFFFF;
  --surface-raised:#F3F4F6;
  --border:        #E5E7EB;

  /* Text */
  --text:          #111827;
  --text-muted:    #6B7280;
  --text-light:    #9CA3AF;

  /* Brand */
  --primary:       #2563EB;
  --primary-hover: #1D4ED8;
  --primary-light: #EFF6FF;

  /* Status */
  --success:       #16A34A;
  --success-light: #F0FDF4;
  --warning:       #D97706;
  --warning-light: #FFFBEB;
  --danger:        #DC2626;
  --danger-light:  #FEF2F2;
  --info:          #0891B2;
  --info-light:    #ECFEFF;
  --neutral:       #6B7280;
  --neutral-light: #F9FAFB;

  /* Application status colors */
  --status-submitted:   var(--info);
  --status-shortlisted: #7C3AED;
  --status-interview:   var(--warning);
  --status-offered:     var(--success);
  --status-rejected:    var(--danger);
  --status-withdrawn:   var(--neutral);
  --status-cancelled:   var(--neutral);

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,.10);

  /* Typography */
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --text-xs:   12px;
  --text-sm:   14px;
  --text-base: 16px;
  --text-lg:   18px;
  --text-xl:   20px;
  --text-2xl:  24px;
  --text-3xl:  30px;
  --text-4xl:  36px;
  --fw-normal: 400;
  --fw-medium: 500;
  --fw-semibold: 600;
  --fw-bold:   700;
}
```

### src/styles/global.css
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
@import './tokens.css';

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { font-size: 16px; }
body {
  font-family: var(--font-sans);
  font-size: var(--text-base);
  color: var(--text);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
}
a { color: var(--primary); text-decoration: none; }
a:hover { text-decoration: underline; }
img { max-width: 100%; display: block; }

/* Focus ring */
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

/* Skip link */
.skip-link {
  position: absolute; top: -100%; left: 0;
  background: var(--primary); color: white;
  padding: var(--space-2) var(--space-4);
}
.skip-link:focus { top: 0; }
```

---

## Shared Components

### Button (`src/components/Button.tsx`)
```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}
```
- Primary: `background: var(--primary)`, white text
- Ghost: transparent background, primary text
- Danger: `background: var(--danger)`, white text
- Loading state: replace children with `<Spinner size="sm" />`, disabled
- Full-width option for mobile forms

### FormField (`src/components/FormField.tsx`)
```tsx
interface FormFieldProps {
  label: string
  error?: string
  required?: boolean
  hint?: string
  children: React.ReactNode
}
```
- Wraps any input, renders label + error message slot
- Required fields marked with asterisk: `<span aria-hidden="true">*</span>`
- Error text has `role="alert"` for screen readers

### StatusBadge (`src/components/StatusBadge.tsx`)
```tsx
const STATUS_CONFIG = {
  SUBMITTED:   { label: 'Submitted',   color: 'var(--status-submitted)' },
  SHORTLISTED: { label: 'Shortlisted', color: 'var(--status-shortlisted)' },
  INTERVIEW:   { label: 'Interview',   color: 'var(--status-interview)' },
  OFFERED:     { label: 'Offered',     color: 'var(--status-offered)' },
  REJECTED:    { label: 'Rejected',    color: 'var(--status-rejected)' },
  WITHDRAWN:   { label: 'Withdrawn',   color: 'var(--status-withdrawn)' },
  CANCELLED:   { label: 'Cancelled',   color: 'var(--status-cancelled)' },
  ACTIVE:      { label: 'Active',      color: 'var(--success)' },
  CLOSED:      { label: 'Closed',      color: 'var(--neutral)' },
  PENDING:     { label: 'Pending',     color: 'var(--warning)' },
  SUSPENDED:   { label: 'Suspended',   color: 'var(--danger)' },
}
// Always uses both color AND text — never color-only (WCAG)
```

### Modal (`src/components/Modal.tsx`)
- `isOpen`, `onClose`, `title`, `children`, `footer`
- Traps focus (Tab cycles through focusable children only)
- Escape key closes
- Overlay click closes
- `aria-modal="true"`, `role="dialog"`, `aria-labelledby`

### Pagination (`src/components/Pagination.tsx`)
```tsx
interface PaginationProps {
  page: number         // 0-based
  totalPages: number
  onPageChange: (page: number) => void
}
// Renders: ← Previous | Page 2 of 10 | Next →
// Disabled state on first/last page
```

### FileUpload (`src/components/FileUpload.tsx`)
```tsx
interface FileUploadProps {
  accept: string         // e.g., ".pdf,application/pdf"
  maxSizeMB: number
  onFileSelect: (file: File) => void
  currentFileName?: string
}
// Drag-and-drop zone (dashed border on dragover)
// Click to browse fallback
// Client-side validation: type + size BEFORE showing in UI
// Shows: filename, size, × to clear
// Error state: "File must be PDF" or "File exceeds 5 MB"
```

### Toast (`src/components/Toast.tsx`)
- Reads from `toastStore`
- Position: top-right, z-index 9999
- Types: success (green left border), error (red), info (blue)
- Auto-dismiss after 4 seconds
- Stacks max 3

### Skeleton (`src/components/Skeleton.tsx`)
```tsx
// Animated gray pulse bars
<Skeleton height={20} width="100%" />
<Skeleton height={20} width="60%" />
// Used in tables: render 5 skeleton rows while loading
```

### EmptyState (`src/components/EmptyState.tsx`)
```tsx
interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
}
// Centered, icon (simple SVG), title, description, optional CTA button
```

---

## State Management

### src/store/authStore.ts (Zustand)
```ts
interface User {
  id: number
  email: string
  role: 'APPLICANT' | 'EMPLOYER' | 'ADMIN'
  firstName?: string
  lastName?: string
  companyName?: string
}

interface AuthStore {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
  setAccessToken: (token: string) => void
  initialize: () => Promise<void>  // called on app mount — try refresh token
}
```

### src/store/toastStore.ts (Zustand)
```ts
interface Toast { id: string; type: 'success' | 'error' | 'info'; message: string }
interface ToastStore {
  toasts: Toast[]
  success: (message: string) => void
  error: (message: string) => void
  info: (message: string) => void
  dismiss: (id: string) => void
}
```

---

## API Client

### src/api/client.ts
```ts
import axios from 'axios'

const client = axios.create({ baseURL: '/api' })

// Request interceptor: attach JWT
client.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: handle 401
let isRefreshing = false
client.interceptors.response.use(
  res => res,
  async err => {
    if (err.response?.status === 401 && !err.config._retry) {
      err.config._retry = true
      if (!isRefreshing) {
        isRefreshing = true
        try {
          const { data } = await axios.post('/api/auth/refresh', {
            refreshToken: localStorage.getItem('refreshToken')
          })
          useAuthStore.getState().setAccessToken(data.accessToken)
          isRefreshing = false
          return client(err.config)
        } catch {
          isRefreshing = false
          useAuthStore.getState().logout()
        }
      }
    }
    return Promise.reject(err)
  }
)
```

### src/api/auth.ts, jobs.ts, applications.ts, etc.
One file per domain, each exports typed functions:
```ts
// auth.ts
export const login = (email: string, password: string) =>
  client.post<AuthResponse>('/auth/login', { email, password })

// jobs.ts
export const searchJobs = (params: JobSearchParams) =>
  client.get<PagedResponse<JobResponse>>('/jobs', { params })
```

---

## Router

### src/router/AppRouter.tsx
```tsx
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to={`/login?redirect=${location.pathname}`} replace />
  return <>{children}</>
}

function RoleRoute({ role, children }: { role: string; children: React.ReactNode }) {
  const user = useAuthStore(s => s.user)
  if (user?.role !== role) return <Navigate to="/error/403" replace />
  return <>{children}</>
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<GuestLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/jobs" element={<JobListings />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify" element={<EmailVerification />} />
      </Route>
      {/* Applicant */}
      <Route element={<ProtectedRoute><RoleRoute role="APPLICANT"><ApplicantLayout /></RoleRoute></ProtectedRoute>}>
        <Route path="/applicant/dashboard" element={<ApplicantDashboard />} />
        <Route path="/applicant/applications" element={<MyApplications />} />
        <Route path="/applicant/saved-jobs" element={<SavedJobs />} />
        <Route path="/applicant/profile" element={<ApplicantProfile />} />
        <Route path="/account/settings" element={<AccountSettings />} />
      </Route>
      {/* Employer */}
      <Route element={<ProtectedRoute><RoleRoute role="EMPLOYER"><EmployerLayout /></RoleRoute></ProtectedRoute>}>
        <Route path="/employer/dashboard" element={<EmployerDashboard />} />
        <Route path="/employer/jobs" element={<MyJobPosts />} />
        <Route path="/employer/jobs/new" element={<PostJob />} />
        <Route path="/employer/jobs/:id/edit" element={<EditJob />} />
        <Route path="/employer/jobs/:id/applicants" element={<JobApplicants />} />
        <Route path="/employer/profile" element={<CompanyProfile />} />
        <Route path="/account/settings" element={<AccountSettings />} />
      </Route>
      {/* Admin */}
      <Route element={<ProtectedRoute><RoleRoute role="ADMIN"><AdminLayout /></RoleRoute></ProtectedRoute>}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<ManageUsers />} />
        <Route path="/admin/employers/pending" element={<PendingEmployers />} />
        <Route path="/admin/jobs" element={<ManageJobs />} />
        <Route path="/admin/audit" element={<AuditLog />} />
      </Route>
      {/* Errors */}
      <Route path="/error/403" element={<Error403 />} />
      <Route path="*" element={<Error404 />} />
    </Routes>
  )
}
```

---

## Pages — Detailed UX Spec

### Home (`/`)
Layout:
```
┌─ NAV (sticky) ─────────────────────────────────────────────┐
│  [Logo]  Browse Jobs          [Register] [Login]           │
└────────────────────────────────────────────────────────────┘
┌─ HERO ─────────────────────────────────────────────────────┐
│  h1: Find your next role                                   │
│  ┌─────────────────────────┐  [Search →]                   │
│  │ Job title or keyword... │                               │
│  └─────────────────────────┘                               │
└────────────────────────────────────────────────────────────┘
┌─ FEATURED JOBS (6 cards, 3-column grid) ───────────────────┐
│  [Card: Title | Company | Location | Type badge]  ×6       │
└────────────────────────────────────────────────────────────┘
┌─ FOOTER ───────────────────────────────────────────────────┐
│  © 2026 Job Portal                                         │
└────────────────────────────────────────────────────────────┘
```
Search input → navigates to `/jobs?keyword=...`

### Login (`/login`)
Form validation (zod):
```ts
const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required')
})
```
- After 5 failed attempts: show banner "Your account has been temporarily locked. Try again in 15 minutes."
- `?redirect` param: after successful login, `navigate(redirect || roleDashboard)`
- Role dashboard redirect: APPLICANT → `/applicant/dashboard`, EMPLOYER → `/employer/dashboard`, ADMIN → `/admin/dashboard`

### Register (`/register`) — 2-step
Step 1: Two cards, visually distinct:
```
┌────────────────────┐  ┌────────────────────┐
│   I'm looking      │  │   I'm hiring       │
│   for a job        │  │                    │
│   [Applicant]      │  │   [Employer]       │
└────────────────────┘  └────────────────────┘
```
Step 2 (Applicant) — zod schema:
```ts
z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email(),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/\d/, 'Must contain at least one number'),
  confirmPassword: z.string()
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
})
```
Step 2 (Employer): adds `companyName` (required) + `registrationNumber` (required)

Success screen: "Check your email to verify your account" with envelope icon, link back to login.

### Forgot Password
- Email input + Submit
- Always shows: "If an account exists with this email, you will receive a reset link shortly."
- No reveal of account existence

### Reset Password (`/reset-password?token=…`)
- On mount: `GET /api/auth/validate-reset-token?token=…`
- If invalid/expired: show error state with link to `/forgot-password`
- If valid: show new password + confirm password form
- Same zod password policy

### Email Verification (`/verify?token=…`)
- On mount: `GET /api/auth/verify?token=…`
- Success: "Your email has been verified. You can now log in." + Login button
- Error: "This link has expired or is invalid. Please register again." + Register link

### Job Listings (`/jobs`)
```
┌─ NAV ──────────────────────────────────────────────────────┐
├─ FILTERS (280px sidebar) ──┬─ RESULTS ─────────────────────┤
│ Category (select)          │ 48 jobs found                 │
│ Location (text)            │ ┌─ Job Card ────────────────┐ │
│ Job Type (radio)           │ │ Java Developer            │ │
│ Min Salary (number)        │ │ Acme Corp · Dublin        │ │
│                            │ │ [Full-time] · 2 days ago  │ │
│ [Apply Filters]            │ └───────────────────────────┘ │
│ [Clear]                    │  ×10 cards                    │
│                            │ ← Prev | Page 1 of 5 | Next → │
└────────────────────────────┴───────────────────────────────┘
```
- `useDebounce(keyword, 300)` before firing API call
- Loading: 5 skeleton cards
- Empty state: "No jobs found. Try different keywords or filters."

### Job Detail (`/jobs/:id`)
```
┌─ Title (h1) ────────────────────────────────────────────────┐
│  [Company Logo] Acme Corp · Dublin · Full-time              │
│  Salary: €40k–€50k · Closes 30 Nov 2026                    │
│  [Apply Now]  [Bookmark icon]                               │
├─ Description ───────────────────────────────────────────────┤
│  <formatted prose>                                          │
├─ About the Company (card, right sidebar / below on mobile) ─┤
│  Logo, company name, brief description, website link        │
└─────────────────────────────────────────────────────────────┘
```
- Apply button: visible to Applicants only; Guests see "Login to Apply"
- Already applied: show "You have applied for this role" badge + application status
- Bookmark: filled/outline BookmarkIcon, calls toggle API

**Application Modal (when Apply Now clicked):**
```
┌─ Apply for: Java Developer at Acme Corp ─────────────────┐
│                                                           │
│  Upload CV (PDF, max 5 MB) *                             │
│  ┌─────────────────────────────────────────────────┐     │
│  │  Drag and drop your CV here, or click to browse │     │
│  └─────────────────────────────────────────────────┘     │
│  [resume.pdf — 1.2 MB] ×                                  │
│                                                           │
│  Cover Letter (optional)                                  │
│  ┌─────────────────────────────────────────────────┐     │
│  │                                                 │     │
│  │                                                 │     │
│  └─────────────────────────────────────────────────┘     │
│                                                           │
│  [Cancel]           [Submit Application →]               │
└──────────────────────────────────────────────────────────┘
```

### Applicant Dashboard (`/applicant/dashboard`)
```
Welcome back, Jane
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│ Applications     │ │ In Progress      │ │ Saved Jobs       │
│ Submitted: 12    │ │ 3                │ │ 5                │
└──────────────────┘ └──────────────────┘ └──────────────────┘
Recent Activity
  ┌────────────────────────────────────────────────────────┐
  │ Java Developer at Acme Corp  [Shortlisted]  2 days ago │
  │ React Engineer at TechCo     [Submitted]    5 days ago │
  └────────────────────────────────────────────────────────┘
[Search Jobs]
```

### My Applications (`/applicant/applications`)
Table layout:
| Job Title | Company | Applied | Status | Actions |
|---|---|---|---|---|
| Java Developer | Acme Corp | 10 Nov | [Submitted] | Withdraw |
| React Engineer | TechCo | 8 Nov | [Shortlisted] | — |

- Withdraw: disabled if status ≠ SUBMITTED
- Withdraw click → confirmation modal → DELETE /api/applications/:id
- Loading: 5 skeleton rows

### Applicant Profile (`/applicant/profile`)
Two-section layout:
1. **Profile Info** (react-hook-form):
   - Headline (text, 255 char limit + counter)
   - Summary (textarea, 1000 char limit + counter)
   - Skills (tag input: type + Enter/comma to add, × to remove)
   - Phone, Location
   - [Save Profile] button
2. **CV Section**:
   - If CV exists: "Current CV: resume.pdf (uploaded 10 Nov 2026)" + Download link
   - FileUpload component (PDF ≤5MB)
   - [Upload CV] button

### Account Settings (`/account/settings`)
**Change Password** section:
```
Current Password  [•••••••••]  [show]
New Password      [•••••••••]  (≥8 chars, 1 uppercase, 1 digit)
Confirm Password  [•••••••••]
[Update Password]
```
On success: "Password updated. Please log in again." → automatic logout + redirect to `/login`

**Danger Zone** (Could priority — soft delete):
```
Delete Account
Permanently remove your account and all associated data.
[Request Account Deletion]
```
→ Confirmation modal with typed confirmation

### Employer Dashboard (`/employer/dashboard`)
```
┌──────────┐ ┌───────────────┐ ┌─────────────────┐ ┌───────────────┐
│ Active   │ │ Total         │ │ New Today       │ │ Pending       │
│ Jobs: 5  │ │ Applications  │ │ 3               │ │ Review: 7     │
│          │ │ 42            │ │                 │ │               │
└──────────┘ └───────────────┘ └─────────────────┘ └───────────────┘

Recent Job Posts                            [+ Post a New Job]
┌────────────────────────────────────────────────────────────────┐
│ Java Developer  |  [Active]  |  12 apps  |  [View] [Edit] [X] │
│ React Engineer  |  [Active]  |   8 apps  |  [View] [Edit] [X] │
└────────────────────────────────────────────────────────────────┘
```
If account pending approval: show yellow banner at top:
> "Your account is pending administrator approval. You will receive an email once approved."

### Post Job (`/employer/jobs/new`)
zod schema:
```ts
z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  category: z.string().optional(),
  location: z.string().optional(),
  jobType: z.enum(['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP']).optional(),
  salaryRange: z.string().optional(),
  closingDate: z.string()
    .refine(d => !d || new Date(d) > new Date(), 'Closing date must be in the future')
    .optional()
})
```
Live character count under description. Required fields marked with *.

**Duplicate detection** (409 from API with `warning: true`):
```
┌─ Warning ─────────────────────────────────────────────────┐
│ You posted a similar job "Java Developer in Dublin"        │
│ 3 days ago. Would you like to post it again?              │
│                           [Cancel]  [Post Anyway →]       │
└───────────────────────────────────────────────────────────┘
```

### Job Applicants (`/employer/jobs/:id/applicants`)
```
← Back to My Jobs
Java Developer

[Search applicants...]   [Filter by status ▼]

┌──────────────────────────────────────────────────────────────┐
│ Name         │ Applied    │ Status        │ CV   │ Update    │
│─────────────────────────────────────────────────────────────│
│ Jane Doe     │ 10 Nov     │ [Submitted]   │ [↓]  │ [▼] [OK] │
│ John Smith   │ 9 Nov      │ [Shortlisted] │ [↓]  │ [▼] [OK] │
└──────────────────────────────────────────────────────────────┘
← Prev | Page 1 of 3 | Next →
```
Status dropdown options: SHORTLISTED, INTERVIEW, OFFERED, REJECTED
"Update" button sends PATCH request + shows success toast + updates row

### Admin Dashboard (`/admin/dashboard`)
```
┌──────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────────┐
│ Total Users  │ │ Active Jobs   │ │ Apps This     │ │ Pending Approvals│
│ 234          │ │ 48            │ │ Month: 127    │ │ [3]              │
└──────────────┘ └───────────────┘ └───────────────┘ └──────────────────┘

Recent Activity                        Quick Actions
┌────────────────────────────┐  ┌─────────────────────────────────────────┐
│ Admin approved Acme Corp   │  │ [Approve Pending Employers (3)]         │
│ Jane's status → Shortlisted│  │ [Manage Users]                          │
│ ...                        │  │ [Manage Jobs]                           │
└────────────────────────────┘  │ [View Audit Log]                        │
                                └─────────────────────────────────────────┘
```

### Pending Employers (`/admin/employers/pending`)
```
Company Name   | Email          | Reg No.    | Date     | Actions
Acme Corp      | hr@acme.com    | IE123456   | 10 Nov   | [Approve] [Reject]
TechCo Ltd     | jobs@tech.co   | IE654321   | 9 Nov    | [Approve] [Reject]
```
Reject → Modal:
```
Reject Employer: Acme Corp

Reason (required)
┌────────────────────────────────────────────────┐
│                                                │
└────────────────────────────────────────────────┘
[Cancel]                              [Confirm Rejection]
```

### Manage Users (`/admin/users`)
```
[Search users...]   [Role: All ▼]   [Status: All ▼]   [Export CSV ↓]

ID | Name     | Email         | Role       | Status     | Registered | Actions
1  | Jane Doe | jane@test.com | Applicant  | [Active]   | 1 Nov      | [Suspend]
2  | Acme HR  | hr@acme.com   | Employer   | [Active]   | 5 Nov      | [Suspend]
3  | Bad Actor| bad@test.com  | Applicant  | [Suspended]| 8 Nov      | [Unsuspend]
```
Suspend → Confirmation modal: "Suspend Jane Doe's account? They will not be able to log in."

### Manage Jobs (`/admin/jobs`)
```
[Search jobs...]   [Status: All ▼]

Title            | Employer    | Status  | Apps | Posted  | Actions
Java Developer   | Acme Corp   | [Active]| 12   | 1 Nov   | [Delete]
React Engineer   | TechCo      | [Closed]|  8   | 5 Nov   | [Delete]
```
Delete → Modal: "Permanently delete 'Java Developer'? All 12 associated applications will be archived."

### Audit Log (`/admin/audit`)
```
[Search: actor, action, target...]

Timestamp        | Actor         | Action                      | Target
20 Nov 10:32:00  | admin@portal  | EMPLOYER_APPROVED            | Acme Corp (ID: 5)
20 Nov 09:15:00  | hr@acme.com   | APPLICATION_STATUS_UPDATED   | Application #42: SHORTLISTED
```

### Error Pages
- **403**: "Access Denied" with brief explanation + "Go Home" button
- **404**: "Page Not Found" with search bar embedded

---

## Hooks

### useDebounce (`src/hooks/useDebounce.ts`)
```ts
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
```

### usePagination (`src/hooks/usePagination.ts`)
```ts
function usePagination(initialPage = 0, pageSize = 10) {
  const [page, setPage] = useState(initialPage)
  const goTo = (p: number) => setPage(p)
  const next = () => setPage(p => p + 1)
  const prev = () => setPage(p => Math.max(0, p - 1))
  return { page, pageSize, goTo, next, prev }
}
```

---

## Accessibility Checklist

- All form inputs have `<label htmlFor="...">` association
- Colour contrast ratio ≥4.5:1 on all text (blue-600 on white = 4.63:1 — passes AA)
- Status badges use colour + text, never colour alone
- Focus ring visible on all interactive elements (`:focus-visible`)
- Modal traps focus (Tab cycles within)
- Skip-to-main link at top of each page
- `aria-live="polite"` on toast container
- Loading states announced with `aria-busy`
- Empty state with descriptive text
- Form error messages with `role="alert"`
