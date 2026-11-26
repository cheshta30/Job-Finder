import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { savedJobsApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { Button } from '../../components/Button'
import { useToastStore } from '../../store/toastStore'

export default function SavedJobsPage() {
  const toast = useToastStore()
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = async (pg = 0) => {
    setLoading(true)
    try {
      const res = await savedJobsApi.list({ page: pg, size: 10 })
      setData(res.data)
      setPage(pg)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const unsave = async (jobId: number) => {
    try {
      await savedJobsApi.toggle(jobId)
      toast.success('Job removed from saved jobs.')
      load(page)
    } catch {}
  }

  if (loading) return <Spinner />

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Saved Jobs</h1>
      {data?.content?.length === 0 ? (
        <EmptyState message="No saved jobs yet." detail="Browse jobs and bookmark the ones you like." />
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {data.content.map((s: any) => (
              <div key={s.jobId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600 }}>{s.title}</h3>
                  <StatusBadge status={s.status} />
                </div>
                <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 4 }}>{s.companyName}</p>
                <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 16 }}>{s.location} · {s.jobType?.replace('_', ' ')}</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/jobs/${s.jobId}`}><Button size="sm">View Job</Button></Link>
                  <Button variant="ghost" size="sm" onClick={() => unsave(s.jobId)}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
    </div>
  )
}
