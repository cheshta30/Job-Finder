import { useEffect, useState } from 'react'
import { adminApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToastStore } from '../../store/toastStore'

export default function ManageJobs() {
  const toast = useToastStore()
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [confirmJob, setConfirmJob] = useState<any>(null)
  const [deleting, setDeleting] = useState(false)

  const load = async (pg = 0) => {
    const res = await adminApi.jobs({ search: search || undefined, page: pg, size: 10 })
    setData(res.data); setPage(pg)
  }

  useEffect(() => { load() }, [])

  const deleteJob = async () => {
    if (!confirmJob) return
    setDeleting(true)
    try {
      await adminApi.deleteJob(confirmJob.jobId)
      toast.success('Job deleted.')
      setConfirmJob(null)
      load(page)
    } finally { setDeleting(false) }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Manage Jobs</h1>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load(0)}
          placeholder="Search jobs"
          style={{ padding: '8px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', flex: 1 }} />
        <Button variant="ghost" onClick={() => load(0)}>Search</Button>
      </div>

      {!data ? <Spinner /> : data.content?.length === 0 ? (
        <EmptyState message="No jobs match your search." />
      ) : (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Title', 'Employer', 'Category', 'Status', 'Posted', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--font-sm)', color: 'var(--color-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.content.map((j: any) => (
                <tr key={j.jobId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 500 }}>{j.title}</td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{j.companyName}</td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{j.category}</td>
                  <td style={{ padding: '14px 16px' }}><StatusBadge status={j.status} /></td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{new Date(j.postedAt).toLocaleDateString()}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <Button size="sm" variant="danger" onClick={() => setConfirmJob(j)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
      {confirmJob && (
        <ConfirmModal
          title={`Delete "${confirmJob.title}"`}
          description="Permanently delete this job? All associated applications will be archived as CANCELLED. This cannot be undone."
          confirmLabel="Delete Job"
          onConfirm={deleteJob}
          onCancel={() => setConfirmJob(null)}
          loading={deleting}
        />
      )}
    </div>
  )
}
