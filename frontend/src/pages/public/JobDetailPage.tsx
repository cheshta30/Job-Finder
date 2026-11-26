import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { jobsApi, applicationsApi, savedJobsApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'
import { Button } from '../../components/Button'
import { FileUpload } from '../../components/FileUpload'
import { Spinner } from '../../components/Spinner'

export default function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuthStore()
  const toast = useToastStore()

  const [job, setJob] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    jobsApi.getById(id!).then(r => setJob(r.data)).catch(() => navigate('/error/404')).finally(() => setLoading(false))
  }, [id])

  const handleApply = () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/jobs/${id}`)
      return
    }
    setApplyOpen(true)
  }

  const submitApplication = async () => {
    if (!cvFile) { toast.error('Please select a CV file.'); return }
    setSubmitting(true)
    const fd = new FormData()
    fd.append('jobId', String(id))
    fd.append('coverLetter', coverLetter)
    fd.append('cvFile', cvFile)
    try {
      await applicationsApi.submit(fd)
      toast.success('Application submitted!')
      setApplyOpen(false)
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Failed to submit application.')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleSave = async () => {
    if (!isAuthenticated) { navigate(`/login?redirect=/jobs/${id}`); return }
    try {
      const { data } = await savedJobsApi.toggle(Number(id))
      setSaved(data.saved)
      toast.success(data.message)
    } catch {}
  }

  if (loading) return <Spinner />
  if (!job) return null

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 32px' }}>
      <Link to="/jobs" style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', textDecoration: 'none', display: 'inline-block', marginBottom: 20 }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-muted)')}
      >← Back to Jobs</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-3xl)', marginBottom: 8 }}>{job.title}</h1>
          <p style={{ color: 'var(--color-muted)' }}>{job.companyName} · {job.location}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {user?.role === 'APPLICANT' && (
            <button onClick={toggleSave} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer' }}>
              {saved ? '🔖' : '📌'}
            </button>
          )}
          {user?.role !== 'EMPLOYER' && user?.role !== 'ADMIN' && (
            <Button onClick={handleApply}>
              {isAuthenticated ? 'Apply Now' : 'Login to Apply'}
            </Button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 32 }}>
        <div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
            {job.jobType && <span style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-sm)' }}>{job.jobType.replace('_', ' ')}</span>}
            {job.salaryRange && <span style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{job.salaryRange}</span>}
            {job.closingDate && <span style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>Closes: {job.closingDate}</span>}
          </div>
          <div style={{ lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{job.description}</div>
        </div>
        <div>
          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
            <h3 style={{ marginBottom: 12 }}>{job.companyName}</h3>
            {job.companyDescription && <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', lineHeight: 1.6 }}>{job.companyDescription}</p>}
            {job.websiteUrl && <a href={job.websiteUrl} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 12, fontSize: 'var(--font-sm)' }}>Visit website</a>}
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {applyOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setApplyOpen(false)}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: 32, width: 540, maxWidth: '90%' }}>
            <h2 style={{ marginBottom: 20 }}>Apply for {job.title}</h2>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 'var(--font-sm)', fontWeight: 500, display: 'block', marginBottom: 6 }}>CV (PDF, max 5MB) *</label>
              <FileUpload onFile={setCvFile} currentFileName={cvFile?.name} />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ fontSize: 'var(--font-sm)', fontWeight: 500, display: 'block', marginBottom: 6 }}>Cover Letter (optional)</label>
              <textarea value={coverLetter} onChange={e => setCoverLetter(e.target.value)} rows={4}
                style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }} />
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setApplyOpen(false)}>Cancel</Button>
              <Button onClick={submitApplication} loading={submitting}>Submit Application</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
