import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, aiApi } from '../../api'
import { Spinner } from '../../components/Spinner'
import AiHealthGauge from '../../components/AiHealthGauge'
import AiIssueCard from '../../components/AiIssueCard'

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null)
  const [insights, setInsights] = useState<any>(null)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState('')
  const regenDebounce = useRef(false)

  useEffect(() => { adminApi.stats().then(r => setStats(r.data)) }, [])

  const loadInsights = async (force = false) => {
    if (regenDebounce.current) return
    regenDebounce.current = true
    setTimeout(() => { regenDebounce.current = false }, 5000)
    setInsightsLoading(true)
    setInsightsError('')
    try {
      const { data } = await aiApi.adminInsights(force)
      setInsights(data)
    } catch {
      setInsightsError('AI insights unavailable. Try again later.')
    } finally {
      setInsightsLoading(false)
    }
  }

  useEffect(() => { loadInsights() }, [])

  if (!stats) return <Spinner />

  const cards = [
    { label: 'Total Users', value: stats.totalUsers },
    { label: 'Active Jobs', value: stats.activeJobs },
    { label: 'Applications This Month', value: stats.applicationsThisMonth },
    { label: 'Pending Approvals', value: stats.pendingEmployerApprovals, alert: stats.pendingEmployerApprovals > 0 },
  ]

  const issues = insights?.issues ?? []

  return (
    <div>
      <h1 style={{ marginBottom: 32 }}>Admin Dashboard</h1>

      {/* Stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 40 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: 'var(--color-surface)', border: `1px solid ${c.alert ? 'var(--color-danger)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-lg)', padding: 24 }}>
            <div style={{ fontSize: 'var(--font-3xl)', fontWeight: 700, color: c.alert ? 'var(--color-danger)' : 'var(--color-text)', marginBottom: 4 }}>{c.value}</div>
            <div style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 40 }}>
        {[
          { to: '/admin/employers/pending', label: 'Pending Employers', desc: 'Review and approve employer registrations' },
          { to: '/admin/users', label: 'Manage Users', desc: 'Suspend or unsuspend user accounts' },
          { to: '/admin/jobs', label: 'Manage Jobs', desc: 'Review and delete job listings' },
          { to: '/admin/audit', label: 'Audit Log', desc: 'View all admin actions' },
        ].map(c => (
          <Link key={c.to} to={c.to} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 24, transition: 'box-shadow 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}>
              <h3 style={{ marginBottom: 6 }}>{c.label}</h3>
              <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{c.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* AI Insights */}
      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h2 style={{ fontSize: 'var(--font-xl)', marginBottom: 4 }}>AI System Insights</h2>
            {insights?.generatedAt && !insightsLoading && (
              <p style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                Generated {new Date(insights.generatedAt).toLocaleTimeString()}
                {insights.cached ? ' · cached' : ''}
              </p>
            )}
          </div>
          <button
            onClick={() => loadInsights(true)}
            disabled={insightsLoading}
            style={{
              background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-md)',
              padding: '8px 16px', fontSize: 'var(--font-sm)', cursor: insightsLoading ? 'not-allowed' : 'pointer',
              opacity: insightsLoading ? 0.7 : 1,
            }}
          >
            {insightsLoading ? 'Generating...' : 'Regenerate'}
          </button>
        </div>

        {insightsLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '20px 0' }}>
            <Spinner />
            <span style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>Analyzing system data with AI...</span>
          </div>
        ) : insightsError ? (
          <p style={{ color: 'var(--color-danger)', fontSize: 'var(--font-sm)' }}>{insightsError}</p>
        ) : insights ? (
          <>
            {/* Health score + summary */}
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', marginBottom: 24 }}>
              <div style={{ textAlign: 'center' }}>
                <AiHealthGauge score={insights.healthScore ?? null} />
                <p style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 6 }}>Health Score</p>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 'var(--font-sm)', color: 'var(--color-text)', lineHeight: 1.6 }}>
                  {insights.summary}
                </p>
              </div>
            </div>

            {/* Issues */}
            {issues.length === 0 ? (
              <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>
                <p style={{ color: '#16A34A', fontSize: 'var(--font-sm)', margin: 0 }}>✓ No issues detected — all systems healthy.</p>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: 'var(--font-sm)', fontWeight: 600, marginBottom: 12, color: 'var(--color-muted)' }}>
                  {issues.length} issue{issues.length !== 1 ? 's' : ''} detected
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {issues.map((issue: any, i: number) => (
                    <AiIssueCard key={i} issue={issue} />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}
