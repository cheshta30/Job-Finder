import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { accountApi } from '../api'
import { useAuthStore } from '../store/authStore'
import { useToastStore } from '../store/toastStore'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { FormField, inputStyles } from '../components/FormField'

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().regex(/^(?=.*[A-Z])(?=.*\d).{8,}$/, 'Min 8 chars, 1 uppercase, 1 digit'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

export default function AccountSettings() {
  const navigate = useNavigate()
  const logout = useAuthStore(s => s.logout)
  const toast = useToastStore()

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: any) => {
    try {
      await accountApi.changePassword(data)
      toast.success('Password changed. Please log in again.')
      logout()
      navigate('/login')
    } catch (e: any) {
      const msg = e.response?.data?.errors?.currentPassword ?? e.response?.data?.message ?? 'Failed to change password.'
      toast.error(msg)
    }
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <h1 style={{ marginBottom: 32 }}>Account Settings</h1>
      <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28 }}>
        <h2 style={{ fontSize: 'var(--font-lg)', marginBottom: 20 }}>Change Password</h2>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField label="Current Password" error={errors.currentPassword?.message as string} required>
            <input {...register('currentPassword')} type="password" style={inputStyles} />
          </FormField>
          <FormField label="New Password" error={errors.newPassword?.message as string} required>
            <input {...register('newPassword')} type="password" style={inputStyles} />
          </FormField>
          <FormField label="Confirm New Password" error={errors.confirmPassword?.message as string} required>
            <input {...register('confirmPassword')} type="password" style={inputStyles} />
          </FormField>
          <Button type="submit" loading={isSubmitting} style={{ alignSelf: 'flex-start' }}>Change Password</Button>
        </form>
      </section>
    </div>
  )
}
