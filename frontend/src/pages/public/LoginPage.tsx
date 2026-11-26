import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})
type Form = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { setAuth } = useAuthStore()
  const toast = useToastStore()

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<Form>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: Form) => {
    try {
      const res = await authApi.login(data)
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken)
      const redirect = params.get('redirect')
      const role = res.data.user.role
      navigate(redirect || (role === 'APPLICANT' ? '/applicant/dashboard' : role === 'EMPLOYER' ? '/employer/dashboard' : '/admin/dashboard'))
    } catch (e: any) {
      const msg = e.response?.data?.message ?? 'Login failed.'
      if (e.response?.status === 423) {
        setError('password', { message: msg })
      } else {
        toast.error(msg)
      }
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - var(--nav-height) - 64px)', padding: 24 }}>
      <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', padding: 40, width: '100%', maxWidth: 400 }}>
        <h1 style={{ fontSize: 'var(--font-2xl)', marginBottom: 8 }}>Sign in</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 28 }}>Welcome back</p>

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <FormField label="Email" error={errors.email?.message} required>
            <input {...register('email')} type="email" autoComplete="email" style={inputStyles} />
          </FormField>
          <FormField label="Password" error={errors.password?.message} required>
            <input {...register('password')} type="password" autoComplete="current-password" style={inputStyles} />
          </FormField>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Link to="/forgot-password" style={{ fontSize: 'var(--font-sm)' }}>Forgot password?</Link>
          </div>

          <Button type="submit" loading={isSubmitting} style={{ width: '100%' }}>Sign In</Button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 'var(--font-sm)', color: 'var(--color-muted)' }}>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  )
}
