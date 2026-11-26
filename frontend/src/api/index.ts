import client from './client'

export const authApi = {
  register: (data: object) => client.post('/auth/register', data),
  verify: (token: string) => client.get(`/auth/verify?token=${token}`),
  login: (data: { email: string; password: string }) => client.post('/auth/login', data),
  refresh: (refreshToken: string) => client.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) => client.post('/auth/logout', { refreshToken }),
  forgotPassword: (email: string) => client.post('/auth/forgot-password', { email }),
  resetPassword: (data: object) => client.post('/auth/reset-password', data),
}

export const jobsApi = {
  search: (params: object) => client.get('/jobs', { params }),
  getById: (id: number | string) => client.get(`/jobs/${id}`),
  create: (data: object) => client.post('/jobs', data),
  update: (id: number | string, data: object) => client.put(`/jobs/${id}`, data),
  updateStatus: (id: number | string, status: string) => client.patch(`/jobs/${id}/status`, { status }),
  myJobs: (params?: object) => client.get('/jobs/employer/mine', { params }),
  getApplicants: (id: number | string, params?: object) => client.get(`/jobs/${id}/applicants`, { params }),
}

export const applicationsApi = {
  submit: (formData: FormData) => client.post('/applications', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  mine: (params?: object) => client.get('/applications/mine', { params }),
  withdraw: (id: number) => client.delete(`/applications/${id}`),
  updateStatus: (id: number, status: string) => client.patch(`/applications/${id}/status`, { status }),
  downloadCv: (id: number) => client.get(`/applications/${id}/cv`, { responseType: 'blob' }),
}

export const savedJobsApi = {
  toggle: (jobId: number) => client.post(`/saved-jobs/${jobId}`),
  list: (params?: object) => client.get('/saved-jobs', { params }),
}

export const profileApi = {
  getApplicant: () => client.get('/applicant/profile'),
  updateApplicant: (data: object) => client.put('/applicant/profile', data),
  uploadCv: (file: File) => {
    const fd = new FormData()
    fd.append('cvFile', file)
    return client.post('/applicant/profile/cv', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getEmployer: () => client.get('/employer/profile'),
  updateEmployer: (data: object) => client.put('/employer/profile', data),
  uploadLogo: (file: File) => {
    const fd = new FormData()
    fd.append('logoFile', file)
    return client.post('/employer/profile/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
}

export const categoriesApi = {
  list: () => client.get('/categories'),
}

export const adminApi = {
  stats: () => client.get('/admin/stats'),
  pendingEmployers: (params?: object) => client.get('/admin/employers/pending', { params }),
  approveEmployer: (userId: number) => client.patch(`/admin/employers/${userId}/approve`),
  rejectEmployer: (userId: number, reason: string) => client.patch(`/admin/employers/${userId}/reject`, { reason }),
  users: (params?: object) => client.get('/admin/users', { params }),
  suspendUser: (userId: number) => client.patch(`/admin/users/${userId}/suspend`),
  unsuspendUser: (userId: number) => client.patch(`/admin/users/${userId}/unsuspend`),
  exportCsv: () => client.get('/admin/users/export/csv', { responseType: 'blob' }),
  jobs: (params?: object) => client.get('/admin/jobs', { params }),
  deleteJob: (jobId: number) => client.delete(`/admin/jobs/${jobId}`),
  audit: (params?: object) => client.get('/admin/audit', { params }),
}

export const accountApi = {
  changePassword: (data: object) => client.post('/account/change-password', data),
}

export const publicApi = {
  stats: () => client.get('/public/stats'),
}

export const aiApi = {
  evaluateCandidate: (jobId: number | string, appId: number | string, force = false) =>
    client.post(`/jobs/${jobId}/applicants/${appId}/evaluate${force ? '?force=true' : ''}`),
  aiJobSearch: (query: string, page = 0, size = 10) =>
    client.get('/jobs/search/ai', { params: { query, page, size } }),
  adminInsights: (force = false) =>
    client.get('/admin/ai-insights', { params: { force } }),
}
