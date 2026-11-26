import { useEffect, useState, Fragment } from 'react'
import { useParams, Link } from 'react-router-dom'
import { jobsApi, applicationsApi, aiApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Spinner } from '../../components/Spinner'
import { EmptyState } from '../../components/EmptyState'
import { Pagination } from '../../components/Pagination'
import { Button } from '../../components/Button'
import AiScoreCard from '../../components/AiScoreCard'
import { useToastStore } from '../../store/toastStore'

export default function JobApplicants() {
  const { id } = useParams()
  const toast = useToastStore()
  const [job, setJob] = useState<any>(null)
  const [data, setData] = useState<any>(null)
  const [page, setPage] = useState(0)
  const [statusSelections, setStatusSelections] = useState<Record<number, string>>({})
  const [updating, setUpdating] = useState<number | null>(null)
  const [evaluations, setEvaluations] = useState<Record<number, any>>({})
  const [evaluating, setEvaluating] = useState<number | null>(null)
  const [expandedEval, setExpandedEval] = useState<number | null>(null)

  const load = async (pg = 0) => {
    const [jobRes, appsRes] = await Promise.all([
      jobsApi.getById(id!),
      jobsApi.getApplicants(id!, { page: pg, size: 10 })
    ])
    setJob(jobRes.data)
    setData(appsRes.data)
    setPage(pg)
    // Load any existing evaluations from response
    const evals: Record<number, any> = {}
    appsRes.data.content?.forEach((a: any) => {
      if (a.aiEvaluation) evals[a.applicationId] = a.aiEvaluation
    })
    setEvaluations(prev => ({ ...prev, ...evals }))
  }

  useEffect(() => { load() }, [id])

  const updateStatus = async (applicationId: number) => {
    const status = statusSelections[applicationId]
    if (!status) return
    setUpdating(applicationId)
    try {
      await applicationsApi.updateStatus(applicationId, status)
      toast.success('Status updated. Applicant notified.')
      load(page)
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Failed to update status.')
    } finally { setUpdating(null) }
  }

  const downloadCv = async (applicationId: number, name: string) => {
    try {
      const res = await applicationsApi.downloadCv(applicationId)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `cv_${name.replace(' ', '_')}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Failed to download CV.') }
  }

  const evaluate = async (applicationId: number, force = false) => {
    if (force && !window.confirm('This will override the existing evaluation. Continue?')) return
    setEvaluating(applicationId)
    try {
      const { data: evalData } = await aiApi.evaluateCandidate(id!, applicationId, force)
      setEvaluations(prev => ({ ...prev, [applicationId]: evalData }))
      setExpandedEval(applicationId)
      toast.success('AI evaluation complete.')
    } catch (e: any) {
      const msg = e.response?.data?.message ?? 'AI evaluation failed.'
      toast.error(msg)
    } finally { setEvaluating(null) }
  }

  if (!data || !job) return <Spinner />

  return (
    <div>
      <Link to="/employer/jobs" style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>← Back to My Jobs</Link>
      <h1 style={{ margin: '12px 0 24px' }}>{job.title} — Applicants</h1>

      {data.content?.length === 0 ? (
        <EmptyState message="No applications for this job yet." />
      ) : (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                  {['Name', 'Date Applied', 'Status', 'CV', 'AI Evaluate', 'Update Status', ''].map(h => (
                    <th key={h} style={{ padding: '10px 16px', fontSize: 'var(--font-sm)', color: 'var(--color-muted)', fontWeight: 500, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.content.map((a: any) => (
                  <Fragment key={a.applicationId}>
                    <tr style={{ borderBottom: expandedEval === a.applicationId ? 'none' : '1px solid var(--color-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <p style={{ fontWeight: 500 }}>{a.applicantName}</p>
                        <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{a.applicantEmail}</p>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 'var(--font-sm)' }}>{new Date(a.appliedAt).toLocaleDateString()}</td>
                      <td style={{ padding: '14px 16px' }}><StatusBadge status={a.status} /></td>
                      <td style={{ padding: '14px 16px' }}>
                        <Button size="sm" variant="ghost" onClick={() => downloadCv(a.applicationId, a.applicantName)}>Download CV</Button>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {evaluations[a.applicationId] ? (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <button
                              onClick={() => setExpandedEval(expandedEval === a.applicationId ? null : a.applicationId)}
                              style={{
                                background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 'var(--radius-md)',
                                padding: '4px 10px', fontSize: 12, cursor: 'pointer', color: '#1D4ED8', fontWeight: 500,
                              }}
                            >
                              Score: {evaluations[a.applicationId].overallScore} {expandedEval === a.applicationId ? '▲' : '▼'}
                            </button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={evaluating === a.applicationId}
                            disabled={!a.cvFilePath || evaluating !== null}
                            title={!a.cvFilePath ? 'No CV uploaded' : 'Evaluate with AI'}
                            onClick={() => evaluate(a.applicationId)}
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            AI Evaluate
                          </Button>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <select
                          value={statusSelections[a.applicationId] ?? ''}
                          onChange={e => setStatusSelections(s => ({ ...s, [a.applicationId]: e.target.value }))}
                          style={{ padding: '6px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-sm)' }}
                        >
                          <option value="">Select...</option>
                          {['SHORTLISTED', 'INTERVIEW', 'OFFERED', 'REJECTED'].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <Button size="sm" loading={updating === a.applicationId}
                          disabled={!statusSelections[a.applicationId]}
                          onClick={() => updateStatus(a.applicationId)}>
                          Update
                        </Button>
                      </td>
                    </tr>
                    {expandedEval === a.applicationId && evaluations[a.applicationId] && (
                      <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td colSpan={7} style={{ padding: '0 16px 16px' }}>
                          <AiScoreCard
                            eval_={evaluations[a.applicationId]}
                            onReEvaluate={() => evaluate(a.applicationId, true)}
                            reEvaluating={evaluating === a.applicationId}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={data.totalPages} onPageChange={load} />
        </>
      )}
    </div>
  )
}
