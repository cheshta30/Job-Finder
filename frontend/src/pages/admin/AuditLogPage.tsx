import { useEffect, useState } from 'react'
import { adminApi } from '../../api'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { Button } from '../../components/Button'

export default function AuditLogPage() {
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')

  const load = async (pg = 0) => {
    const res = await adminApi.audit({ search: search || undefined, page: pg, size: 20 })
    setData(res.data); setPage(pg)
  }

  useEffect(() => { load() }, [])

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Audit Log</h1>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load(0)}
          placeholder="Search by actor or action"
          style={{ padding: '8px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', flex: 1 }} />
        <Button variant="ghost" onClick={() => load(0)}>Search</Button>
      </div>
      {!data ? <Spinner /> : data.content?.length === 0 ? (
        <EmptyState message="No audit log entries." />
      ) : (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Timestamp', 'Actor', 'Action', 'Target', 'Details'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--font-sm)', color: 'var(--color-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.content.map((a: any) => (
                <tr key={a.logId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '12px 16px', fontSize: 'var(--font-sm)', whiteSpace: 'nowrap' }}>{new Date(a.createdAt).toLocaleString()}</td>
                  <td style={{ padding: '12px 16px', fontSize: 'var(--font-sm)' }}>{a.actorEmail}</td>
                  <td style={{ padding: '12px 16px', fontSize: 'var(--font-sm)', fontWeight: 500 }}>{a.action}</td>
                  <td style={{ padding: '12px 16px', fontSize: 'var(--font-sm)' }}>{a.targetType} #{a.targetId}</td>
                  <td style={{ padding: '12px 16px', fontSize: 'var(--font-sm)', color: 'var(--color-muted)' }}>{a.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
    </div>
  )
}
