import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

interface Props {
  children: React.ReactNode
  role?: 'APPLICANT' | 'EMPLOYER' | 'ADMIN'
}

export function ProtectedRoute({ children, role }: Props) {
  const { isAuthenticated, user } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (role && user?.role !== role) {
    return <Navigate to="/error/403" replace />
  }

  return <>{children}</>
}
