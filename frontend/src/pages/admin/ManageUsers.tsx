import { useEffect, useState } from 'react'
import { adminApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToastStore } from '../../store/toastStore'

export default function ManageUsers() {
  const toast = useToastStore()
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'unsuspend' | null>(null)
  const [loading, setLoading] = useState(false)

  const load = async (pg = 0) => {
    const res = await adminApi.users({ search: search || undefined, page: pg, size: 10 })
    setData(res.data); setPage(pg)
  }

  useEffect(() => { load() }, [])

  const confirm = async () => {
    if (!confirmId || !confirmAction) return
    setLoading(true)
    try {
      if (confirmAction === 'suspend') await adminApi.suspendUser(confirmId)
      else await adminApi.unsuspendUser(confirmId)
      toast.success(`Account ${confirmAction === 'suspend' ? 'suspended' : 'unsuspended'}.`)
      setConfirmId(null)
      load(page)
    } finally { setLoading(false) }
  }

  const exportCsv = async () => {
    try {
      const res = await adminApi.exportCsv()
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = 'users.csv'; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Export failed.') }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1>Manage Users</h1>
        <Button variant="ghost" onClick={exportCsv}>Export CSV</Button>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load(0)}
          placeholder="Search by name or email"
          style={{ padding: '8px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', flex: 1 }} />
        <Button variant="ghost" onClick={() => load(0)}>Search</Button>
      </div>

      {!data ? <Spinner /> : data.content?.length === 0 ? (
        <EmptyState message="No users match your search." />
      ) : (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Name', 'Email', 'Role', 'Status', 'Registered', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--font-sm)', color: 'var(--color-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.content.map((u: any) => (
                <tr key={u.userId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '14px 16px' }}>
                    {u.role === 'APPLICANT' ? (
                      <a href="/applicant/profile" style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 500 }}
                        onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                      >{u.firstName} {u.lastName}</a>
                    ) : (
                      <span>{u.firstName} {u.lastName}</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{u.email}</td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{u.role}</td>
                  <td style={{ padding: '14px 16px' }}><StatusBadge status={u.status} /></td>
                  <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: '14px 16px' }}>
                    {u.status === 'ACTIVE' && (
                      <Button size="sm" variant="danger" onClick={() => { setConfirmId(u.userId); setConfirmAction('suspend') }}>Suspend</Button>
                    )}
                    {u.status === 'SUSPENDED' && (
                      <Button size="sm" variant="success" onClick={() => { setConfirmId(u.userId); setConfirmAction('unsuspend') }}>Unsuspend</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
      {confirmId && (
        <ConfirmModal
          title={confirmAction === 'suspend' ? 'Suspend Account' : 'Unsuspend Account'}
          description={confirmAction === 'suspend' ? 'The user will immediately be unable to log in.' : 'The user will regain access to their account.'}
          confirmLabel={confirmAction === 'suspend' ? 'Confirm Suspend' : 'Confirm Unsuspend'}
          confirmVariant={confirmAction === 'suspend' ? 'danger' : 'primary'}
          onConfirm={confirm}
          onCancel={() => setConfirmId(null)}
          loading={loading}
        />
      )}
    </div>
  )
}
