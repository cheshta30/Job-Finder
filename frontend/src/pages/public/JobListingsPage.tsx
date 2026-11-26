import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { jobsApi, savedJobsApi, aiApi } from '../../api'
import { StatusBadge } from '../../components/StatusBadge'
import { Pagination } from '../../components/Pagination'
import { Button } from '../../components/Button'
import { useToastStore } from '../../store/toastStore'
import { useAuthStore } from '../../store/authStore'

const CATEGORIES = [
  '', 'Information Technology', 'Engineering', 'Finance & Accounting',
  'Marketing & Sales', 'Healthcare', 'Education',
  'Customer Service', 'Design & Creative', 'Legal', 'Operations & Logistics',
]

function SkeletonCard() {
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ width: 200, height: 18, background: '#E5E7EB', borderRadius: 4, marginBottom: 8 }} />
          <div style={{ width: 120, height: 14, background: '#F3F4F6', borderRadius: 4 }} />
        </div>
        <div style={{ width: 70, height: 22, background: '#F3F4F6', borderRadius: 20 }} />
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ width: 80, height: 14, background: '#F3F4F6', borderRadius: 4 }} />
        <div style={{ width: 100, height: 14, background: '#F3F4F6', borderRadius: 4 }} />
      </div>
    </div>
  )
}

function inputStyle(extra?: React.CSSProperties): React.CSSProperties {
  return {
    width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)', fontSize: 'var(--font-sm)', boxSizing: 'border-box',
    ...extra,
  }
}

export default function JobListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToastStore()
  const { user } = useAuthStore()

  const getParam = (k: string) => searchParams.get(k) ?? ''
  const getNumParam = (k: string) => { const v = searchParams.get(k); return v ? parseInt(v) : undefined }
  const getBoolParam = (k: string) => { const v = searchParams.get(k); return v === 'true' ? true : v === 'false' ? false : undefined }

  const [filters, setFilters] = useState({
    keyword: getParam('keyword'),
    category: getParam('category'),
    location: getParam('location'),
    jobType: getParam('jobType'),
    experienceLevel: getParam('experienceLevel'),
    remote: getBoolParam('remote'),
    salaryMin: getNumParam('salaryMin'),
    salaryMax: getNumParam('salaryMax'),
    daysPosted: getNumParam('daysPosted'),
  })
  const [page, setPage] = useState(Math.max(0, parseInt(searchParams.get('page') ?? '0') || 0))
  const [jobs, setJobs] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set())
  const [savingId, setSavingId] = useState<number | null>(null)

  // AI search
  const [aiQuery, setAiQuery] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiInterpretation, setAiInterpretation] = useState<string | null>(null)

  // Salary validation
  const [salaryError, setSalaryError] = useState('')

  // Debounce ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const buildParams = useCallback((f: typeof filters, pg: number) => {
    const p: Record<string, string> = {}
    if (f.keyword) p.keyword = f.keyword
    if (f.category) p.category = f.category
    if (f.location) p.location = f.location
    if (f.jobType) p.jobType = f.jobType
    if (f.experienceLevel) p.experienceLevel = f.experienceLevel
    if (f.remote) p.remote = 'true'
    if (f.salaryMin != null) p.salaryMin = String(f.salaryMin)
    if (f.salaryMax != null) p.salaryMax = String(f.salaryMax)
    if (f.daysPosted != null) p.daysPosted = String(f.daysPosted)
    if (pg > 0) p.page = String(pg)
    return p
  }, [])

  const search = useCallback(async (f: typeof filters, pg: number) => {
    if (f.salaryMin != null && f.salaryMax != null && f.salaryMin > f.salaryMax) {
      setSalaryError('Min salary must be ≤ max salary')
      return
    }
    setSalaryError('')
    setLoading(true)
    setSearchParams(buildParams(f, pg), { replace: true })
    try {
      const apiParams: any = { ...f, page: pg, size: 10 }
      // Backend param name is isRemote, not remote
      if (apiParams.remote !== undefined) { apiParams.isRemote = apiParams.remote; delete apiParams.remote }
      if (apiParams.remote === undefined) delete apiParams.remote
      const { data } = await jobsApi.search(apiParams)
      setJobs(data)
      setPage(pg)
    } catch {
      toast.error('Failed to load jobs.')
    } finally {
      setLoading(false)
    }
  }, [buildParams, setSearchParams, toast])

  // Initial load
  useEffect(() => { search(filters, page) }, [])  // eslint-disable-line

  const setFilter = (key: keyof typeof filters, value: any) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(next, 0), 300)
  }

  const clearFilters = () => {
    const empty = { keyword: '', category: '', location: '', jobType: '', experienceLevel: '', remote: undefined, salaryMin: undefined, salaryMax: undefined, daysPosted: undefined }
    setFilters(empty)
    setAiInterpretation(null)
    setSalaryError('')
    navigate('/jobs')
    search(empty, 0)
  }

  const handleAiSearch = async () => {
    if (!aiQuery.trim()) return
    setAiLoading(true)
    try {
      const { data } = await aiApi.aiJobSearch(aiQuery, 0, 10)
      setJobs(data)
      setPage(0)
      setAiInterpretation(`AI interpreted: "${aiQuery}"`)
      setSearchParams({ aiQuery: aiQuery }, { replace: true })
    } catch {
      toast.error('AI search unavailable, try typing in the keyword field.')
    } finally {
      setAiLoading(false)
    }
  }

  const toggleSave = async (jobId: number) => {
    if (!user) { navigate('/login?redirect=/jobs'); return }
    setSavingId(jobId)
    try {
      await savedJobsApi.toggle(jobId)
      setSavedIds(prev => {
        const next = new Set(prev)
        if (next.has(jobId)) next.delete(jobId); else next.add(jobId)
        return next
      })
    } catch { toast.error('Failed to save job.') }
    finally { setSavingId(null) }
  }

  const hasFilters = filters.keyword || filters.category || filters.location || filters.jobType ||
    filters.experienceLevel || filters.remote || filters.salaryMin != null || filters.salaryMax != null || filters.daysPosted != null

  return (
    <div style={{ display: 'flex', gap: 32, padding: '32px', maxWidth: 1200, margin: '0 auto' }}>
      {/* Filters sidebar */}
      <aside style={{ width: 268, flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 'var(--font-lg)', margin: 0 }}>Filters</h2>
          {hasFilters && (
            <button onClick={clearFilters} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontSize: 'var(--font-sm)' }}>
              Clear all
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Keyword</label>
            <input value={filters.keyword} onChange={e => setFilter('keyword', e.target.value)} placeholder="Job title or skill" style={inputStyle()} />
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Category</label>
            <select value={filters.category} onChange={e => setFilter('category', e.target.value)} style={inputStyle()}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c || 'All Categories'}</option>)}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Location</label>
            <input value={filters.location} onChange={e => setFilter('location', e.target.value)} placeholder="City or region" style={inputStyle()} />
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Job Type</label>
            <select value={filters.jobType} onChange={e => setFilter('jobType', e.target.value)} style={inputStyle()}>
              <option value="">All Types</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Experience Level</label>
            <select value={filters.experienceLevel} onChange={e => setFilter('experienceLevel', e.target.value)} style={inputStyle()}>
              <option value="">All Levels</option>
              <option value="ENTRY">Entry Level</option>
              <option value="MID">Mid Level</option>
              <option value="SENIOR">Senior Level</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Salary (₹/year)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number" placeholder="Min" min={0} value={filters.salaryMin ?? ''}
                onChange={e => setFilter('salaryMin', e.target.value ? parseInt(e.target.value) : undefined)}
                style={inputStyle({ width: '50%' })}
              />
              <input
                type="number" placeholder="Max" min={0} value={filters.salaryMax ?? ''}
                onChange={e => setFilter('salaryMax', e.target.value ? parseInt(e.target.value) : undefined)}
                style={inputStyle({ width: '50%' })}
              />
            </div>
            {salaryError && <p style={{ color: 'var(--color-danger)', fontSize: 11, marginTop: 4 }}>{salaryError}</p>}
          </div>

          <div>
            <label style={{ fontSize: 'var(--font-sm)', display: 'block', marginBottom: 4, fontWeight: 500 }}>Posted Within</label>
            <select value={filters.daysPosted ?? ''} onChange={e => setFilter('daysPosted', e.target.value ? parseInt(e.target.value) : undefined)} style={inputStyle()}>
              <option value="">Any Time</option>
              <option value="1">Last 24 Hours</option>
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox" id="remote-toggle" checked={!!filters.remote}
              onChange={e => setFilter('remote', e.target.checked || undefined)}
              style={{ width: 16, height: 16, cursor: 'pointer' }}
            />
            <label htmlFor="remote-toggle" style={{ fontSize: 'var(--font-sm)', fontWeight: 500, cursor: 'pointer' }}>Remote Only</label>
          </div>
        </div>
      </aside>

      {/* Results */}
      <main style={{ flex: 1, minWidth: 0 }}>
        {/* AI Search bar */}
        <div style={{ background: 'linear-gradient(135deg, #EFF6FF, #F0FDF4)', border: '1px solid #BFDBFE', borderRadius: 'var(--radius-lg)', padding: 16, marginBottom: 20 }}>
          <p style={{ fontSize: 'var(--font-sm)', fontWeight: 600, marginBottom: 8, color: 'var(--color-primary)' }}>AI-Powered Search</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAiSearch()}
              placeholder="e.g. remote senior React developer paying above 20 LPA"
              style={{ flex: 1, padding: '8px 12px', border: '1px solid #93C5FD', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-sm)' }}
            />
            <Button size="sm" loading={aiLoading} onClick={handleAiSearch}>Search with AI</Button>
          </div>
          {aiInterpretation && (
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, background: '#DBEAFE', color: '#1D4ED8', padding: '2px 8px', borderRadius: 20 }}>{aiInterpretation}</span>
              <button onClick={() => { setAiInterpretation(null); setAiQuery(''); search(filters, 0) }} style={{ background: 'none', border: 'none', fontSize: 11, color: 'var(--color-muted)', cursor: 'pointer' }}>clear</button>
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3, 4, 5].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : jobs?.content?.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ fontSize: 'var(--font-lg)', color: 'var(--color-muted)', marginBottom: 16 }}>No jobs match your filters</p>
            {hasFilters && <Button variant="ghost" onClick={clearFilters}>Clear all filters</Button>}
          </div>
        ) : (
          <>
            <p style={{ color: 'var(--color-muted)', marginBottom: 16, fontSize: 'var(--font-sm)' }}>
              {jobs?.totalElements ?? 0} jobs found
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {jobs?.content?.map((job: any) => {
                const isSaved = savedIds.has(job.jobId) || job.isSaved
                return (
                  <div key={job.jobId} style={{ position: 'relative' }}>
                    <Link to={`/jobs/${job.jobId}`} style={{ textDecoration: 'none' }}>
                      <div style={{
                        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-lg)', padding: 20,
                        transition: 'box-shadow 0.15s',
                      }}
                        onMouseEnter={e => (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
                        onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ fontSize: 'var(--font-lg)', marginBottom: 4, color: 'var(--color-text)' }}>{job.title}</h3>
                            <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{job.companyName}</p>
                          </div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {job.jobType && <StatusBadge status={job.jobType.replace('_', ' ')} />}
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12, fontSize: 'var(--font-sm)', color: 'var(--color-muted)' }}>
                          {job.location && <span>📍 {job.location}</span>}
                          {job.remote && <span style={{ color: '#16A34A', fontWeight: 500 }}>Remote</span>}
                          {job.salaryRange && <span>💰 {job.salaryRange}</span>}
                          {job.experienceLevel && <span style={{ background: '#F3F4F6', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>{job.experienceLevel}</span>}
                          {job.category && <span>{job.category}</span>}
                        </div>
                      </div>
                    </Link>
                    {/* Bookmark button */}
                    <button
                      onClick={() => toggleSave(job.jobId)}
                      disabled={savingId === job.jobId}
                      title={isSaved ? 'Remove from saved' : 'Save job'}
                      style={{
                        position: 'absolute', top: 16, right: 16,
                        background: 'none', border: 'none', cursor: 'pointer',
                        fontSize: 20, lineHeight: 1, color: isSaved ? 'var(--color-primary)' : 'var(--color-border)',
                        transition: 'color 0.15s',
                        zIndex: 1,
                      }}
                    >
                      {isSaved ? '♥' : '♡'}
                    </button>
                  </div>
                )
              })}
            </div>
            <Pagination page={page} totalPages={jobs?.totalPages ?? 0} onPageChange={pg => search(filters, pg)} />
          </>
        )}
      </main>
    </div>
  )
}
