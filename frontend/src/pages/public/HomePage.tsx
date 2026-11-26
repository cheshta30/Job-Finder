import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { publicApi } from '../../api'

const CATEGORIES = [
  'Information Technology', 'Engineering', 'Finance & Accounting',
  'Marketing & Sales', 'Healthcare', 'Education',
  'Customer Service', 'Design & Creative', 'Legal', 'Operations & Logistics',
]

function CounterCard({ value, label }: { value: number | null; label: string }) {
  const display = value === null ? '—' : value.toLocaleString()
  return (
    <div style={{ textAlign: 'center', padding: '24px 16px' }}>
      <div style={{ fontSize: 'var(--font-4xl)', fontWeight: 800, color: 'var(--color-primary)', marginBottom: 4 }}>
        {display}
      </div>
      <div style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{label}</div>
    </div>
  )
}

function JobCard({ job }: { job: any }) {
  const initials = (job.companyName ?? 'Co').slice(0, 2).toUpperCase()
  return (
    <Link to={`/jobs/${job.jobId}`} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)', padding: 20, height: '100%', boxSizing: 'border-box',
        transition: 'box-shadow 0.15s, transform 0.15s',
      }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none' }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--color-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 'var(--font-sm)', flexShrink: 0,
          }}>
            {job.companyLogoUrl
              ? <img src={job.companyLogoUrl} alt="" style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', objectFit: 'cover' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
              : initials}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, margin: 0, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {job.title}
            </h3>
            <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', margin: 0 }}>{job.companyName}</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {job.jobType && (
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#EFF6FF', color: '#1D4ED8', fontWeight: 500 }}>
              {job.jobType.replace('_', ' ')}
            </span>
          )}
          {job.remote && (
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#F0FDF4', color: '#16A34A', fontWeight: 500 }}>
              Remote
            </span>
          )}
          {job.location && !job.remote && (
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#F9FAFB', color: 'var(--color-muted)', fontWeight: 400 }}>
              {job.location}
            </span>
          )}
        </div>
        {job.salaryRange && (
          <p style={{ marginTop: 10, fontSize: 'var(--font-sm)', color: 'var(--color-text)', fontWeight: 500 }}>
            {job.salaryRange}
          </p>
        )}
      </div>
    </Link>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    publicApi.stats().then(r => setStats(r.data)).catch(() => {})
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (keyword.trim()) navigate(`/jobs?keyword=${encodeURIComponent(keyword.trim())}`)
    else navigate('/jobs')
  }

  const featured = stats?.featuredJobs ?? []

  return (
    <div>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, #EFF6FF 0%, #FAFAFA 100%)',
        padding: '80px 32px 60px',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <h1 style={{ fontSize: 'var(--font-4xl)', marginBottom: 12, lineHeight: 1.2 }}>
            Find your next dream role
          </h1>
          <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-lg)', marginBottom: 36 }}>
            Thousands of jobs from verified employers across India
          </p>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, maxWidth: 520, margin: '0 auto 24px' }}>
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="Job title, skill, or company..."
              style={{
                flex: 1, padding: '12px 16px', border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)', fontSize: 'var(--font-base)',
                outline: 'none',
              }}
            />
            <Button type="submit" size="lg">Search</Button>
          </form>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link to="/jobs"><Button variant="ghost" size="sm">Browse All Jobs</Button></Link>
            <Link to="/register"><Button variant="ghost" size="sm">Post a Job Free</Button></Link>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <CounterCard value={stats?.totalJobs ?? null} label="Jobs Available" />
          <CounterCard value={stats?.totalCompanies ?? null} label="Companies Hiring" />
          <CounterCard value={stats?.totalApplicants ?? null} label="Registered Applicants" />
          <CounterCard value={stats?.totalApplications ?? null} label="Applications Submitted" />
        </div>
      </section>

      {/* Featured Jobs */}
      {featured.length > 0 && (
        <section style={{ padding: '56px 32px', maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <div>
              <h2 style={{ fontSize: 'var(--font-2xl)', marginBottom: 4 }}>Featured Jobs</h2>
              <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>Handpicked opportunities from top employers</p>
            </div>
            <Link to="/jobs"><Button variant="ghost" size="sm">View all jobs →</Button></Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {featured.map((job: any) => <JobCard key={job.jobId} job={job} />)}
          </div>
        </section>
      )}

      {/* Categories */}
      <section style={{ padding: '56px 32px', background: '#F8FAFC', borderTop: '1px solid var(--color-border)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <h2 style={{ fontSize: 'var(--font-2xl)', marginBottom: 8 }}>Browse by Category</h2>
            <p style={{ color: 'var(--color-muted)' }}>Explore opportunities in your field</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {CATEGORIES.map(cat => (
              <Link key={cat} to={`/jobs?category=${encodeURIComponent(cat)}`} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: 'var(--color-surface)', border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)', padding: '16px 20px', textAlign: 'center',
                  fontSize: 'var(--font-sm)', fontWeight: 500, color: 'var(--color-text)',
                  transition: 'background 0.15s, border-color 0.15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = 'var(--color-primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--color-surface)'; e.currentTarget.style.borderColor = 'var(--color-border)' }}
                >
                  {cat}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ padding: '56px 32px', background: 'var(--color-primary)', color: '#fff', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'var(--font-2xl)', marginBottom: 12, color: '#fff' }}>Are you an employer?</h2>
        <p style={{ marginBottom: 24, opacity: 0.85 }}>Post jobs for free and find your perfect candidate with AI-powered screening</p>
        <Link to="/register">
          <Button style={{ background: '#fff', color: 'var(--color-primary)', fontWeight: 600 }} size="lg">
            Get Started Free
          </Button>
        </Link>
      </section>
    </div>
  )
}
