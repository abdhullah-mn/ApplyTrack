import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { deleteApplication, getApplication, updateApplication } from '../api/applications'
import { useAuth } from '../auth/AuthContext'
import ApplicationForm, { readableValue } from './ApplicationForm'

function friendlyError(error) {
  const data = error.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  if (error.response?.status === 404) return 'Application not found.'
  return data?.error || data?.message || 'Could not complete that request. Please try again.'
}

function formatDate(value) {
  return value ? new Date(`${value}T00:00:00`).toLocaleDateString() : 'Not specified'
}

function Detail({ label, children }) {
  return <div>
    <dt className="text-xs font-bold uppercase tracking-[.12em] text-slate-400">{label}</dt>
    <dd className="mt-2 break-words text-slate-800">{children || 'Not specified'}</dd>
  </div>
}

export default function ApplicationDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const listSearchParams = new URLSearchParams(searchParams)
  listSearchParams.delete('edit')
  const listQuery = listSearchParams.toString()
  const listPath = `/applications${listQuery ? `?${listQuery}` : ''}`
  const detailsPath = `/applications/${id}${listQuery ? `?${listQuery}` : ''}`
  const editSearchParams = new URLSearchParams(listSearchParams)
  editSearchParams.set('edit', 'true')
  const editPath = `/applications/${id}?${editSearchParams.toString()}`
  const { logout } = useAuth()
  const [application, setApplication] = useState(null)
  const [editing, setEditing] = useState(() => searchParams.get('edit') === 'true')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadApplication = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setApplication(await getApplication(id))
    } catch (requestError) {
      if (requestError.response?.status === 401) logout()
      else setError(friendlyError(requestError))
    } finally {
      setLoading(false)
    }
  }, [id, logout])

  useEffect(() => { loadApplication() }, [loadApplication])

  async function save(payload) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const updated = await updateApplication(id, payload)
      setApplication(updated)
      setEditing(false)
      setNotice('Application updated.')
      navigate(detailsPath, { replace: true })
    } catch (requestError) {
      if (requestError.response?.status === 401) logout()
      else setError(friendlyError(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete the ${application.jobTitle} application at ${application.companyName}?`)) return
    setDeleting(true)
    setError('')
    try {
      await deleteApplication(id)
      navigate(listPath, { replace: true })
    } catch (requestError) {
      if (requestError.response?.status === 401) logout()
      else setError(friendlyError(requestError))
      setDeleting(false)
    }
  }

  return <main className="mx-auto max-w-5xl px-5 py-10 md:py-14">
    <Link to={listPath} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Back to applications</Link>

    {loading ? <p role="status" className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Loading application...</p>
      : error && !application ? <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center"><p role="alert" className="text-slate-700">{error}</p><button onClick={loadApplication} className="mt-3 font-bold text-indigo-600">Try again</button></section>
      : application && <>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{readableValue(application.status)}</span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">{application.jobTitle}</h1>
            <p className="mt-2 text-lg text-slate-600">{application.companyName}</p>
          </div>
          {!editing && <div className="flex gap-2">
            <button onClick={() => { setEditing(true); setError(''); setNotice(''); navigate(editPath, { replace: true }) }} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">Edit</button>
            <button disabled={deleting} onClick={remove} className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">{deleting ? 'Deleting...' : 'Delete'}</button>
          </div>}
        </div>

        {error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

        {editing ? <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Edit application</h2>
          <ApplicationForm initialValues={application} onSubmit={save} onCancel={() => { setEditing(false); setError(''); navigate(detailsPath, { replace: true }) }} submitting={saving} submitLabel="Save changes" />
        </section> : <div className="mt-8 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Job details</h2>
            <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Company">{application.companyName}</Detail>
              <Detail label="Job title">{application.jobTitle}</Detail>
              <Detail label="Status">{readableValue(application.status)}</Detail>
              <Detail label="Location">{application.location}</Detail>
              <Detail label="Employment type">{application.employmentType ? readableValue(application.employmentType) : null}</Detail>
              <Detail label="Work arrangement">{application.workArrangement ? readableValue(application.workArrangement) : null}</Detail>
              <Detail label="Salary range">{application.salaryRange}</Detail>
              <Detail label="Applied date">{formatDate(application.appliedDate)}</Detail>
              <Detail label="Application deadline">{formatDate(application.applicationDeadline)}</Detail>
              <Detail label="Job URL">{application.jobUrl ? <a href={application.jobUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 hover:text-indigo-700">Open job posting</a> : null}</Detail>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Job description</h2>
            <p className="mt-4 whitespace-pre-wrap break-words leading-7 text-slate-700">{application.jobDescription || 'Not specified'}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Personal notes</h2>
            <p className="mt-4 whitespace-pre-wrap break-words leading-7 text-slate-700">{application.personalNotes || 'Not specified'}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Record information</h2>
            <dl className="mt-6 grid gap-6 sm:grid-cols-2">
              <Detail label="Created">{new Date(application.createdAt).toLocaleString()}</Detail>
              <Detail label="Last updated">{new Date(application.updatedAt).toLocaleString()}</Detail>
            </dl>
          </section>
        </div>}
      </>}
  </main>
}
