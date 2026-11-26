import { useEffect, useState } from 'react'
import { applicationsApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { ConfirmModal } from '../../components/ConfirmModal'
import { Button } from '../../components/Button'
import { useToastStore } from '../../store/toastStore'

export default function MyApplications() {
  const toast = useToastStore()
  const [apps, setApps] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [withdrawing, setWithdrawing] = useState<number | null>(null)
  const [confirmId, setConfirmId] = useState<number | null>(null)

  const load = async (pg = 0) => {
    setLoading(true)
    try {
      const { data } = await applicationsApi.mine({ page: pg, size: 10 })
      setApps(data)
      setPage(pg)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const withdraw = async () => {
    if (!confirmId) return
    setWithdrawing(confirmId)
    try {
      await applicationsApi.withdraw(confirmId)
      toast.success('Application withdrawn')
      setConfirmId(null)
      load(page)
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Failed to withdraw.')
    } finally { setWithdrawing(null) }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>My Applications</h1>
      {apps?.content?.length === 0 ? (
        <EmptyState message="No applications yet." detail="Start searching for jobs to apply." />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {apps.content.map((a: any) => (
              <div key={a.applicationId} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 500 }}>{a.jobTitle}</p>
                  <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{a.companyName} · {new Date(a.appliedAt).toLocaleDateString()}</p>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <StatusBadge status={a.status} />
                  {a.status === 'SUBMITTED' && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmId(a.applicationId)}>Withdraw</Button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={apps.totalPages} onPageChange={load} />
        </>
      )}
      {confirmId && (
        <ConfirmModal
          title="Withdraw Application"
          description="Are you sure you want to withdraw this application? This cannot be undone."
          confirmLabel="Withdraw Application"
          onConfirm={withdraw}
          onCancel={() => setConfirmId(null)}
          loading={withdrawing === confirmId}
        />
      )}
    </div>
  )
}
