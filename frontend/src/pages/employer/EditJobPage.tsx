import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { jobsApi } from '../../api'
import PostJobPage from './PostJobPage'
import { Spinner } from '../../components/Spinner'

export default function EditJobPage() {
  const { id } = useParams()
  const [job, setJob] = useState<any>(null)

  useEffect(() => {
    jobsApi.getById(id!).then(r => setJob(r.data))
  }, [id])

  if (!job) return <Spinner />
  return <PostJobPage jobId={id} initial={{ title: job.title, description: job.description, category: job.category, location: job.location, jobType: job.jobType, salaryRange: job.salaryRange, closingDate: job.closingDate }} />
}
