import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await authApi.forgotPassword(email)
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24 }}>
      <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', padding: 40, width: '100%', maxWidth: 400 }}>
        <h1 style={{ fontSize: 'var(--font-2xl)', marginBottom: 8 }}>Reset password</h1>
        {sent ? (
          <p style={{ color: 'var(--color-muted)', lineHeight: 1.7 }}>
            If an account exists with this email, you will receive a reset link shortly.
            <br /><br />
            <Link to="/login">Back to Login</Link>
          </p>
        ) : (
          <>
            <p style={{ color: 'var(--color-muted)', marginBottom: 24, fontSize: 'var(--font-sm)' }}>Enter your email and we'll send you a reset link.</p>
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <FormField label="Email" required>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={inputStyles} required />
              </FormField>
              <Button type="submit" loading={loading} style={{ width: '100%' }}>Send Reset Link</Button>
            </form>
            <p style={{ textAlign: 'center', marginTop: 20, fontSize: 'var(--font-sm)' }}><Link to="/login">Back to Login</Link></p>
          </>
        )}
      </div>
    </div>
  )
}
