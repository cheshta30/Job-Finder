import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { jobsApi, applicationsApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { Button } from '../../components/Button'

export default function EmployerDashboard() {
  const { user } = useAuthStore()
  const [jobs, setJobs] = useState<any>(null)

  useEffect(() => {
    jobsApi.myJobs({ size: 5 }).then(r => setJobs(r.data))
  }, [])

  const isPending = user?.role === 'EMPLOYER' // status check would come from profile API in real app

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Dashboard</h1>
          <p style={{ color: 'var(--color-muted)' }}>Manage your job posts and applicants</p>
        </div>
        <Link to="/employer/jobs/new"><Button>+ Post a New Job</Button></Link>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 24 }}>
        <h2 style={{ fontSize: 'var(--font-xl)', marginBottom: 12 }}>Recent Job Posts</h2>
        {!jobs ? <Spinner /> : jobs.content?.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>No job posts yet. <Link to="/employer/jobs/new">Post your first job</Link></p>
        ) : (
          jobs.content.map((j: any) => (
            <div key={j.jobId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontWeight: 500 }}>{j.title}</p>
                <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{j.applicationCount} applications</p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <StatusBadge status={j.status} />
                <Link to={`/employer/jobs/${j.jobId}/applicants`}><Button size="sm" variant="ghost">Applicants</Button></Link>
                <Link to={`/employer/jobs/${j.jobId}/edit`}><Button size="sm" variant="ghost">Edit</Button></Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
