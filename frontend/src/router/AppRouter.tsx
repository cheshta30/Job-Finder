import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { GuestLayout } from '../layouts/GuestLayout'
import { ApplicantLayout, EmployerLayout, AdminLayout } from '../layouts/DashboardLayout'
import { ProtectedRoute } from './ProtectedRoute'
import { useAuthStore } from '../store/authStore'

// Public pages
import HomePage from '../pages/public/HomePage'
import JobListingsPage from '../pages/public/JobListingsPage'
import JobDetailPage from '../pages/public/JobDetailPage'
import LoginPage from '../pages/public/LoginPage'
import RegisterPage from '../pages/public/RegisterPage'
import ForgotPasswordPage from '../pages/public/ForgotPasswordPage'
import ResetPasswordPage from '../pages/public/ResetPasswordPage'
import EmailVerificationPage from '../pages/public/EmailVerificationPage'

// Applicant pages
import ApplicantDashboard from '../pages/applicant/ApplicantDashboard'
import MyApplications from '../pages/applicant/MyApplications'
import SavedJobsPage from '../pages/applicant/SavedJobsPage'
import ApplicantProfile from '../pages/applicant/ApplicantProfile'

// Employer pages
import EmployerDashboard from '../pages/employer/EmployerDashboard'
import MyJobPosts from '../pages/employer/MyJobPosts'
import PostJobPage from '../pages/employer/PostJobPage'
import EditJobPage from '../pages/employer/EditJobPage'
import JobApplicants from '../pages/employer/JobApplicants'
import CompanyProfile from '../pages/employer/CompanyProfile'

// Admin pages
import AdminDashboard from '../pages/admin/AdminDashboard'
import ManageUsers from '../pages/admin/ManageUsers'
import PendingEmployers from '../pages/admin/PendingEmployers'
import ManageJobs from '../pages/admin/ManageJobs'
import AuditLogPage from '../pages/admin/AuditLogPage'

// Shared pages
import AccountSettings from '../pages/AccountSettings'
import Error403 from '../pages/Error403'
import Error404 from '../pages/Error404'

function RoleRedirect() {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'APPLICANT') return <Navigate to="/applicant/dashboard" replace />
  if (user?.role === 'EMPLOYER') return <Navigate to="/employer/dashboard" replace />
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
  return <Navigate to="/" replace />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route element={<GuestLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobListingsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify" element={<EmailVerificationPage />} />
        </Route>

        {/* Applicant */}
        <Route element={<ProtectedRoute role="APPLICANT"><ApplicantLayout /></ProtectedRoute>}>
          <Route path="/applicant/dashboard" element={<ApplicantDashboard />} />
          <Route path="/applicant/applications" element={<MyApplications />} />
          <Route path="/applicant/saved-jobs" element={<SavedJobsPage />} />
          <Route path="/applicant/profile" element={<ApplicantProfile />} />
        </Route>

        {/* Employer */}
        <Route element={<ProtectedRoute role="EMPLOYER"><EmployerLayout /></ProtectedRoute>}>
          <Route path="/employer/dashboard" element={<EmployerDashboard />} />
          <Route path="/employer/jobs" element={<MyJobPosts />} />
          <Route path="/employer/jobs/new" element={<PostJobPage />} />
          <Route path="/employer/jobs/:id/edit" element={<EditJobPage />} />
          <Route path="/employer/jobs/:id/applicants" element={<JobApplicants />} />
          <Route path="/employer/profile" element={<CompanyProfile />} />
        </Route>

        {/* Admin */}
        <Route element={<ProtectedRoute role="ADMIN"><AdminLayout /></ProtectedRoute>}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<ManageUsers />} />
          <Route path="/admin/employers/pending" element={<PendingEmployers />} />
          <Route path="/admin/jobs" element={<ManageJobs />} />
          <Route path="/admin/audit" element={<AuditLogPage />} />
        </Route>

        {/* Shared auth-required */}
        <Route path="/account/settings" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />

        {/* Errors + redirect */}
        <Route path="/error/403" element={<Error403 />} />
        <Route path="/dashboard" element={<RoleRedirect />} />
        <Route path="*" element={<Error404 />} />
      </Routes>
    </BrowserRouter>
  )
}
