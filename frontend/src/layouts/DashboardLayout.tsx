import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api'

interface SidebarLink { to: string; label: string }

interface Props {
  links: SidebarLink[]
}

function DashboardLayout({ links }: Props) {
  const { user, logout, refreshToken } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { if (refreshToken) await authApi.logout(refreshToken) } catch {}
    logout()
    navigate('/login')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="sr-only">Skip to main content</a>
      <nav style={{
        height: 'var(--nav-height)', background: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)', position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', padding: '0 32px', gap: 16,
      }}>
        <Link to="/" style={{ fontWeight: 700, fontSize: 'var(--font-lg)', color: 'var(--color-text)', textDecoration: 'none' }}>
          Job Search Portal
        </Link>
        <div style={{ flex: 1 }} />
        <Link
          to={user?.role === 'APPLICANT' ? '/applicant/profile' : user?.role === 'EMPLOYER' ? '/employer/profile' : '/admin/dashboard'}
          style={{ fontSize: 'var(--font-sm)', color: 'var(--color-muted)', textDecoration: 'none' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-muted)')}
        >
          {user?.firstName} {user?.lastName}
        </Link>
        <button onClick={handleLogout} style={{
          background: 'none', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)', padding: '6px 14px', cursor: 'pointer',
          fontSize: 'var(--font-sm)',
        }}>Logout</button>
      </nav>
      <div style={{ display: 'flex', flex: 1 }}>
        <aside style={{
          width: 'var(--sidebar-width)', background: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)', padding: '24px 0',
          position: 'sticky', top: 'var(--nav-height)', height: 'calc(100vh - var(--nav-height))',
          overflowY: 'auto',
        }}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              style={({ isActive }) => ({
                display: 'block', padding: '10px 24px',
                color: isActive ? 'var(--color-primary)' : 'var(--color-text)',
                fontWeight: isActive ? 600 : 400,
                background: isActive ? 'var(--color-primary-light)' : 'transparent',
                textDecoration: 'none', fontSize: 'var(--font-sm)',
                borderLeft: isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
              })}
            >
              {l.label}
            </NavLink>
          ))}
        </aside>
        <main id="main-content" style={{ flex: 1, padding: 32, overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export function ApplicantLayout() {
  return <DashboardLayout links={[
    { to: '/applicant/dashboard', label: 'Dashboard' },
    { to: '/applicant/applications', label: 'My Applications' },
    { to: '/applicant/saved-jobs', label: 'Saved Jobs' },
    { to: '/applicant/profile', label: 'My Profile' },
    { to: '/account/settings', label: 'Account Settings' },
  ]} />
}

export function EmployerLayout() {
  return <DashboardLayout links={[
    { to: '/employer/dashboard', label: 'Dashboard' },
    { to: '/employer/jobs', label: 'My Job Posts' },
    { to: '/employer/profile', label: 'Company Profile' },
    { to: '/account/settings', label: 'Account Settings' },
  ]} />
}

export function AdminLayout() {
  return <DashboardLayout links={[
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/users', label: 'Manage Users' },
    { to: '/admin/employers/pending', label: 'Pending Employers' },
    { to: '/admin/jobs', label: 'Manage Jobs' },
    { to: '/admin/audit', label: 'Audit Log' },
  ]} />
}
