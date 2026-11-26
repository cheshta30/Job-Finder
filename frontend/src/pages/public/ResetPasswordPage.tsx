import { useEffect, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { authApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'
import { Spinner } from '../../components/Spinner'

const schema = z.object({
  newPassword: z.string().regex(/^(?=.*[A-Z])(?=.*\d).{8,}$/, 'Min 8 chars, 1 uppercase, 1 digit'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [tokenValid, setTokenValid] = useState<'loading' | 'valid' | 'invalid'>('loading')
  const [done, setDone] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) })

  const token = params.get('token') ?? ''

  useEffect(() => {
    if (!token) { setTokenValid('invalid'); return }
    // We'll just attempt and handle errors inline — backend validates token on submit
    setTokenValid('valid')
  }, [token])

  const onSubmit = async (data: any) => {
    try {
      await authApi.resetPassword({ token, ...data })
      setDone(true)
    } catch (e: any) {
      setTokenValid('invalid')
    }
  }

  if (tokenValid === 'loading') return <Spinner />

  if (tokenValid === 'invalid') return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ color: 'var(--color-danger)', marginBottom: 12 }}>Link expired</h1>
        <p style={{ color: 'var(--color-muted)', marginBottom: 24 }}>This reset link is invalid or has expired.</p>
        <Link to="/forgot-password">Request a new link</Link>
      </div>
    </div>
  )

  if (done) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ color: 'var(--color-success)', marginBottom: 12 }}>Password reset!</h1>
        <p style={{ color: 'var(--color-muted)', marginBottom: 24 }}>Your password has been reset successfully.</p>
        <Link to="/login">Go to Login</Link>
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24 }}>
      <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', padding: 40, width: '100%', maxWidth: 400 }}>
        <h1 style={{ marginBottom: 24 }}>Choose new password</h1>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField label="New Password" error={errors.newPassword?.message as string} required>
            <input {...register('newPassword')} type="password" style={inputStyles} />
          </FormField>
          <FormField label="Confirm Password" error={errors.confirmPassword?.message as string} required>
            <input {...register('confirmPassword')} type="password" style={inputStyles} />
          </FormField>
          <Button type="submit" loading={isSubmitting} style={{ width: '100%' }}>Reset Password</Button>
        </form>
      </div>
    </div>
  )
}
