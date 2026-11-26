import { useEffect, useState } from 'react'
import { adminApi } from '../../api'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToastStore } from '../../store/toastStore'

export default function PendingEmployers() {
  const toast = useToastStore()
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [rejectId, setRejectId] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async (pg = 0) => {
    const res = await adminApi.pendingEmployers({ page: pg, size: 10 })
    setData(res.data); setPage(pg)
  }

  useEffect(() => { load() }, [])

  const approve = async (userId: number) => {
    try {
      await adminApi.approveEmployer(userId)
      toast.success('Employer approved.')
      load(page)
    } catch { toast.error('Failed to approve.') }
  }

  const confirmReject = async () => {
    if (!rejectId || !reason.trim()) { toast.error('Reason is required.'); return }
    setLoading(true)
    try {
      await adminApi.rejectEmployer(rejectId, reason)
      toast.success('Employer rejected.')
      setRejectId(null)
      setReason('')
      load(page)
    } catch { toast.error('Failed to reject.') }
    finally { setLoading(false) }
  }

  if (!data) return <Spinner />

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Pending Employers</h1>
      {data.content?.length === 0 ? (
        <EmptyState message="No pending employer registrations." />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.content.map((ep: any) => (
              <div key={ep.userId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 500 }}>{ep.companyName}</p>
                  <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{ep.email} · {ep.registrationNumber || 'No reg. no.'}</p>
                  <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>Registered: {new Date(ep.registeredAt).toLocaleDateString()}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="success" size="sm" onClick={() => approve(ep.userId)}>Approve</Button>
                  <Button variant="danger" size="sm" onClick={() => { setRejectId(ep.userId); setReason('') }}>Reject</Button>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
      {rejectId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setRejectId(null)}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: 32, maxWidth: 480, width: '90%' }}>
            <h2 style={{ marginBottom: 16 }}>Reject Employer</h2>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 6 }}>Reason (required)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
              style={{ width: '100%', padding: 10, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', marginBottom: 16 }} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setRejectId(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmReject} loading={loading}>Confirm Rejection</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
