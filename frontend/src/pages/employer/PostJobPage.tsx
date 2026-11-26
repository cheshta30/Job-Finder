import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { jobsApi, categoriesApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'
import { useToastStore } from '../../store/toastStore'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  category: z.string().optional(),
  location: z.string().optional(),
  jobType: z.string().optional(),
  salaryRange: z.string().optional(),
  closingDate: z.string().optional(),
})
type Form = z.infer<typeof schema>

interface Props {
  jobId?: string | number
  initial?: Partial<Form>
}

export default function PostJobPage({ jobId, initial }: Props) {
  const navigate = useNavigate()
  const toast = useToastStore()
  const [categories, setCategories] = useState<any[]>([])
  const [dupWarning, setDupWarning] = useState<any>(null)
  const [pendingData, setPendingData] = useState<any>(null)

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  })
  const description = watch('description') ?? ''

  useEffect(() => { categoriesApi.list().then(r => setCategories(r.data)) }, [])

  const submit = async (data: Form, force = false) => {
    try {
      if (jobId) {
        await jobsApi.update(jobId, data)
        toast.success('Job updated successfully.')
        navigate('/employer/jobs')
      } else {
        await jobsApi.create({ ...data, forceCreate: force })
        toast.success('Job posted successfully!')
        navigate('/employer/jobs')
      }
    } catch (e: any) {
      if (e.response?.status === 409 && e.response.data?.warning) {
        setDupWarning(e.response.data)
        setPendingData(data)
      } else {
        toast.error(e.response?.data?.message ?? 'Failed to save job.')
      }
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ marginBottom: 32 }}>{jobId ? 'Edit Job' : 'Post a Job'}</h1>

      {dupWarning && (
        <div style={{ background: 'var(--color-warning-light)', border: '1px solid var(--color-warning)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 24 }}>
          <p style={{ marginBottom: 12 }}>{dupWarning.message}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setDupWarning(null)}>Cancel</Button>
            <Button size="sm" onClick={() => { setDupWarning(null); submit(pendingData, true) }}>Post Anyway</Button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(d => submit(d))} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <FormField label="Job Title" error={errors.title?.message} required>
          <input {...register('title')} style={inputStyles} />
        </FormField>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <FormField label="Category" error={errors.category?.message}>
            <select {...register('category')} style={inputStyles}>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.categoryId} value={c.name}>{c.name}</option>)}
            </select>
          </FormField>
          <FormField label="Job Type">
            <select {...register('jobType')} style={inputStyles}>
              <option value="">Select type</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
            </select>
          </FormField>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <FormField label="Location">
            <input {...register('location')} style={inputStyles} placeholder="e.g. Dublin, Remote" />
          </FormField>
          <FormField label="Salary Range">
            <input {...register('salaryRange')} style={inputStyles} placeholder="e.g. €40k–€50k" />
          </FormField>
        </div>
        <FormField label="Closing Date">
          <input {...register('closingDate')} type="date" style={inputStyles} />
        </FormField>
        <FormField label="Description" error={errors.description?.message} required>
          <textarea {...register('description')} rows={8} maxLength={2000} style={{ ...inputStyles, resize: 'vertical' }} />
          <span style={{
            fontSize: 'var(--font-sm)', textAlign: 'right',
            color: description.length >= 2000 ? 'var(--color-danger)' : description.length >= 1800 ? 'var(--color-warning)' : 'var(--color-muted)',
          }}>
            {description.length} / 2000 characters
          </span>
        </FormField>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button type="submit" loading={isSubmitting}>{jobId ? 'Save Changes' : 'Publish Now'}</Button>
          <Button variant="ghost" type="button" onClick={() => navigate(-1)}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}
