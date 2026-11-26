import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api'
import { useToastStore } from '../store/toastStore'

export function GuestLayout() {
  const { isAuthenticated, user, logout, refreshToken } = useAuthStore()
  const navigate = useNavigate()
  const toast = useToastStore()

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } catch {}
    logout()
    navigate('/login')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="sr-only" style={{ position: 'absolute', top: -9999 }}>Skip to main content</a>
      <nav style={{
        height: 'var(--nav-height)', background: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)', position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', padding: '0 32px', gap: 32,
      }}>
        <Link to="/" style={{ fontWeight: 700, fontSize: 'var(--font-lg)', color: 'var(--color-text)', textDecoration: 'none' }}>
          Job Search Portal
        </Link>
        <div style={{ flex: 1 }} />
        <Link to="/jobs" style={{ color: 'var(--color-text)', textDecoration: 'none', fontWeight: 500 }}>Browse Jobs</Link>
        {isAuthenticated ? (
          <>
            <Link
              to={user?.role === 'APPLICANT' ? '/applicant/profile' : user?.role === 'EMPLOYER' ? '/employer/profile' : '/admin/dashboard'}
              style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', textDecoration: 'none' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-muted)')}
            >
              {user?.firstName} · {user?.role}
            </Link>
            <button onClick={handleLogout} style={{
              background: 'none', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '6px 14px', cursor: 'pointer',
            }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/register" style={{ color: 'var(--color-text)', textDecoration: 'none' }}>Register</Link>
            <Link to="/login" style={{
              background: 'var(--color-primary)', color: '#fff', padding: '8px 20px',
              borderRadius: 'var(--radius-md)', textDecoration: 'none', fontWeight: 500,
            }}>Login</Link>
          </>
        )}
      </nav>
      <main id="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <footer style={{
        borderTop: '1px solid var(--color-border)', padding: '24px 32px',
        color: 'var(--color-muted)', fontSize: 'var(--font-sm)', textAlign: 'center',
      }}>
        © 2026 Job Search Portal
      </footer>
    </div>
  )
}
