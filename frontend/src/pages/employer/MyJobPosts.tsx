import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { jobsApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { Button } from '../../components/Button'
import { useToastStore } from '../../store/toastStore'

export default function MyJobPosts() {
  const toast = useToastStore()
  const [jobs, setJobs] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = async (pg = 0) => {
    setLoading(true)
    try {
      const { data } = await jobsApi.myJobs({ page: pg, size: 10 })
      setJobs(data); setPage(pg)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const toggleStatus = async (id: number, status: string) => {
    try {
      await jobsApi.updateStatus(id, status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE')
      toast.success('Job status updated.')
      load(page)
    } catch { toast.error('Failed to update status.') }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1>My Job Posts</h1>
        <Link to="/employer/jobs/new"><Button>+ Post a Job</Button></Link>
      </div>
      {jobs?.content?.length === 0 ? (
        <EmptyState message="No job posts yet." detail="Post your first job to start receiving applications." />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {jobs.content.map((j: any) => (
              <div key={j.jobId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 500 }}>{j.title}</p>
                  <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>
                    {j.applicationCount} applications · Closes {j.closingDate ?? 'N/A'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <StatusBadge status={j.status} />
                  <Link to={`/employer/jobs/${j.jobId}/applicants`}><Button size="sm" variant="ghost">Applicants</Button></Link>
                  <Link to={`/employer/jobs/${j.jobId}/edit`}><Button size="sm" variant="ghost">Edit</Button></Link>
                  <Button size="sm" variant="ghost" onClick={() => toggleStatus(j.jobId, j.status)}>
                    {j.status === 'ACTIVE' ? 'Close' : 'Reopen'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={jobs.totalPages} onPageChange={load} />
        </>
      )}
    </div>
  )
}
