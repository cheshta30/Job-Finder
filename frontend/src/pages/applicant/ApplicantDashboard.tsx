import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { applicationsApi, savedJobsApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { Button } from '../../components/Button'

export default function ApplicantDashboard() {
  const { user } = useAuthStore()
  const [apps, setApps] = useState<any>(null)
  const [saved, setSaved] = useState<any>(null)

  useEffect(() => {
    applicationsApi.mine({ size: 5 }).then(r => setApps(r.data))
    savedJobsApi.list({ size: 1 }).then(r => setSaved(r.data))
  }, [])

  return (
    <div>
      <h1 style={{ marginBottom: 8 }}>Welcome back, {user?.firstName}</h1>
      <p style={{ color: 'var(--color-muted)', marginBottom: 32 }}>Here's your activity overview.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 40 }}>
        {[
          { label: 'Applications Submitted', value: apps?.totalElements ?? '—' },
          { label: 'In Progress', value: apps?.content?.filter((a: any) => ['SHORTLISTED','INTERVIEW','OFFERED'].includes(a.status)).length ?? '—' },
          { label: 'Saved Jobs', value: saved?.totalElements ?? '—' },
        ].map(card => (
          <div key={card.label} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 24 }}>
            <div style={{ fontSize: 'var(--font-3xl)', fontWeight: 700, marginBottom: 4 }}>{card.value}</div>
            <div style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{card.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 'var(--font-xl)' }}>Recent Applications</h2>
        <Link to="/applicant/applications" style={{ fontSize: 'var(--font-sm)' }}>View all</Link>
      </div>

      {!apps ? <Spinner /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {apps.content?.slice(0, 5).map((a: any) => (
            <div key={a.applicationId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontWeight: 500 }}>{a.jobTitle}</p>
                <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{a.companyName}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
          {apps.content?.length === 0 && (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--color-muted)' }}>
              No applications yet. <Link to="/jobs">Start searching</Link>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 32 }}>
        <Link to="/jobs"><Button>Search Jobs</Button></Link>
      </div>
    </div>
  )
}
