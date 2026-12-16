import apiClient from './client'

export async function listApplications(params = {}, { signal } = {}) {
  const { data } = await apiClient.get('/api/applications', { params, signal })
  return data
}

export async function getApplication(id) {
  const { data } = await apiClient.get(`/api/applications/${id}`)
  return data
}

export async function createApplication(application) {
  const { data } = await apiClient.post('/api/applications', application)
  return data
}

export async function updateApplication(id, application) {
  const { data } = await apiClient.put(`/api/applications/${id}`, application)
  return data
}

export async function deleteApplication(id) {
  await apiClient.delete(`/api/applications/${id}`)
}
