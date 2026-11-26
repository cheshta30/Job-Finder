import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { authApi } from '../../api'
import { Spinner } from '../../components/Spinner'

export default function EmailVerificationPage() {
  const [params] = useSearchParams()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  useEffect(() => {
    const token = params.get('token')
    if (!token) { setStatus('error'); return }
    authApi.verify(token).then(() => setStatus('success')).catch(() => setStatus('error'))
  }, [])

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 440 }}>
        {status === 'loading' && <Spinner message="Verifying your email..." />}
        {status === 'success' && (
          <>
            <h1 style={{ color: 'var(--color-success)', marginBottom: 12 }}>Email verified!</h1>
            <p style={{ color: 'var(--color-muted)', marginBottom: 24 }}>Your email has been verified. You can now log in.</p>
            <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 500 }}>Go to Login</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 style={{ color: 'var(--color-danger)', marginBottom: 12 }}>Verification failed</h1>
            <p style={{ color: 'var(--color-muted)', marginBottom: 24 }}>This link is invalid or has expired.</p>
            <Link to="/register" style={{ color: 'var(--color-primary)' }}>Register again</Link>
          </>
        )}
      </div>
    </div>
  )
}
