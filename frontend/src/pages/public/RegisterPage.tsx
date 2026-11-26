import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'

const passwordRule = z.string().regex(/^(?=.*[A-Z])(?=.*\d).{8,}$/, 'Min 8 chars, 1 uppercase, 1 digit')

const applicantSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  password: passwordRule,
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

const employerSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  registrationNumber: z.string().optional(),
  email: z.string().email('Invalid email'),
  password: passwordRule,
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

export default function RegisterPage() {
  const [step, setStep] = useState<1 | 2>(1)
  const [role, setRole] = useState<'APPLICANT' | 'EMPLOYER' | null>(null)
  const [done, setDone] = useState(false)
  const navigate = useNavigate()

  const { register: regA, handleSubmit: submitA, formState: { errors: errA, isSubmitting: loadA } } = useForm({ resolver: zodResolver(applicantSchema) })
  const { register: regE, handleSubmit: submitE, formState: { errors: errE, isSubmitting: loadE } } = useForm({ resolver: zodResolver(employerSchema) })

  const onSubmitApplicant = async (data: any) => {
    try {
      await authApi.register({ role: 'APPLICANT', ...data })
      setDone(true)
    } catch (e: any) {
      alert(e.response?.data?.errors?.email ?? e.response?.data?.message ?? 'Registration failed.')
    }
  }

  const onSubmitEmployer = async (data: any) => {
    try {
      await authApi.register({ role: 'EMPLOYER', ...data })
      setDone(true)
    } catch (e: any) {
      alert(e.response?.data?.errors?.email ?? e.response?.data?.message ?? 'Registration failed.')
    }
  }

  if (done) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 24 }}>
        <div style={{ textAlign: 'center', maxWidth: 480 }}>
          <h1 style={{ fontSize: 'var(--font-2xl)', marginBottom: 16 }}>Check your email</h1>
          <p style={{ color: 'var(--color-muted)', lineHeight: 1.7 }}>
            We've sent a verification link to your email address. Please click the link to activate your account.
          </p>
          <p style={{ marginTop: 24 }}><Link to="/login">Back to Login</Link></p>
        </div>
      </div>
    )
  }

  if (step === 1) {
    return (
      <div style={{ maxWidth: 600, margin: '60px auto', padding: '0 24px' }}>
        <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 8 }}>Step 1 of 2</p>
        <h1 style={{ marginBottom: 32 }}>Create your account</h1>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {(['APPLICANT', 'EMPLOYER'] as const).map(r => (
            <button
              key={r}
              onClick={() => { setRole(r); setStep(2) }}
              style={{
                padding: 32, border: `2px solid ${role === r ? 'var(--color-primary)' : 'var(--color-border)'}`,
                borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)',
                cursor: 'pointer', textAlign: 'left',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 'var(--font-lg)', marginBottom: 8 }}>
                {r === 'APPLICANT' ? 'Job Seeker' : 'Employer'}
              </div>
              <div style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>
                {r === 'APPLICANT' ? 'Find and apply for jobs' : 'Post jobs and hire talent'}
              </div>
            </button>
          ))}
        </div>
        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 'var(--font-sm)' }}>
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </div>
    )
  }

  const isApplicant = role === 'APPLICANT'
  return (
    <div style={{ maxWidth: 480, margin: '40px auto', padding: '0 24px' }}>
      <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 4 }}>Step 2 of 2</p>
      <h1 style={{ marginBottom: 28 }}>{isApplicant ? 'Your details' : 'Company details'}</h1>

      {isApplicant ? (
        <form onSubmit={submitA(onSubmitApplicant)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <FormField label="First Name" error={errA.firstName?.message as string} required>
              <input {...regA('firstName')} style={inputStyles} />
            </FormField>
            <FormField label="Last Name" error={errA.lastName?.message as string} required>
              <input {...regA('lastName')} style={inputStyles} />
            </FormField>
          </div>
          <FormField label="Email" error={errA.email?.message as string} required>
            <input {...regA('email')} type="email" style={inputStyles} />
          </FormField>
          <FormField label="Password" error={errA.password?.message as string} required>
            <input {...regA('password')} type="password" style={inputStyles} />
          </FormField>
          <FormField label="Confirm Password" error={errA.confirmPassword?.message as string} required>
            <input {...regA('confirmPassword')} type="password" style={inputStyles} />
          </FormField>
          <Button type="submit" loading={loadA} style={{ width: '100%', marginTop: 8 }}>Create Account</Button>
        </form>
      ) : (
        <form onSubmit={submitE(onSubmitEmployer)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField label="Company Name" error={errE.companyName?.message as string} required>
            <input {...regE('companyName')} style={inputStyles} />
          </FormField>
          <FormField label="Registration Number" error={errE.registrationNumber?.message as string}>
            <input {...regE('registrationNumber')} style={inputStyles} />
          </FormField>
          <FormField label="Email" error={errE.email?.message as string} required>
            <input {...regE('email')} type="email" style={inputStyles} />
          </FormField>
          <FormField label="Password" error={errE.password?.message as string} required>
            <input {...regE('password')} type="password" style={inputStyles} />
          </FormField>
          <FormField label="Confirm Password" error={errE.confirmPassword?.message as string} required>
            <input {...regE('confirmPassword')} type="password" style={inputStyles} />
          </FormField>
          <Button type="submit" loading={loadE} style={{ width: '100%', marginTop: 8 }}>Create Account</Button>
        </form>
      )}
      <button onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: 'var(--color-muted)', cursor: 'pointer', marginTop: 16, fontSize: 'var(--font-sm)' }}>
        ← Back
      </button>
    </div>
  )
}
