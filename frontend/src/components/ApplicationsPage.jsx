import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createApplication, deleteApplication, listApplications, updateApplication } from '../api/applications'
import { useAuth } from '../auth/AuthContext'

const statuses = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED']
const blankForm = { companyName: '', jobTitle: '', status: 'APPLIED' }
const inputClass = 'mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

function readableStatus(status) {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

function friendlyError(error) {
  const data = error.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.error || data?.message || 'Could not complete that request. Please try again.'
}

export default function ApplicationsPage() {
  const { user, logout } = useAuth()
  const [applications, setApplications] = useState([])
  const [form, setForm] = useState(blankForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadApplications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setApplications(await listApplications())
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        return
      }
      setError(friendlyError(requestError))
    } finally {
      setLoading(false)
    }
  }, [logout])

  useEffect(() => { loadApplications() }, [loadApplications])

  function beginEdit(application) {
    setEditingId(application.id)
    setForm({ companyName: application.companyName, jobTitle: application.jobTitle, status: application.status })
    setError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(null)
    setForm(blankForm)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    const payload = {
      companyName: form.companyName.trim(),
      jobTitle: form.jobTitle.trim(),
      status: form.status,
    }
    try {
      if (editingId === null) {
        await createApplication(payload)
        setNotice('Application added.')
      } else {
        await updateApplication(editingId, payload)
        setNotice('Application updated.')
      }
      resetForm()
      await loadApplications()
    } catch (requestError) {
      setError(friendlyError(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function remove(application) {
    if (!window.confirm(`Delete the ${application.jobTitle} application at ${application.companyName}?`)) return
    setError('')
    setNotice('')
    try {
      await deleteApplication(application.id)
      setApplications(current => current.filter(item => item.id !== application.id))
      if (editingId === application.id) resetForm()
      setNotice('Application deleted.')
    } catch (requestError) {
      setError(friendlyError(requestError))
    }
  }

  return <main className="mx-auto max-w-6xl px-5 py-10 md:py-14">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Back to workspace</Link>
        <p className="mt-5 text-sm font-bold uppercase tracking-[.18em] text-indigo-600">Your job search</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">Applications</h1>
        <p className="mt-2 text-slate-600">Keep your opportunities organized, {user?.name}.</p>
      </div>
      <button onClick={logout} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">Log out</button>
    </div>

    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">{editingId === null ? 'Add an application' : 'Edit application'}</h2>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-semibold text-slate-700">Company name
            <input className={inputClass} required maxLength={150} value={form.companyName} onChange={event => setForm(current => ({ ...current, companyName: event.target.value }))} placeholder="e.g. Acme Inc." />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Job title
            <input className={inputClass} required maxLength={150} value={form.jobTitle} onChange={event => setForm(current => ({ ...current, jobTitle: event.target.value }))} placeholder="e.g. Software Engineer" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Status
            <select className={inputClass} value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}>
              {statuses.map(status => <option key={status} value={status}>{readableStatus(status)}</option>)}
            </select>
          </label>
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
          <button disabled={saving} className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
            {saving ? 'Saving...' : editingId === null ? 'Add application' : 'Save changes'}
          </button>
          {editingId !== null && <button type="button" onClick={resetForm} className="w-full rounded-xl border border-slate-300 px-4 py-3 font-bold text-slate-700 hover:bg-slate-50">Cancel edit</button>}
        </form>
      </section>

      <section aria-labelledby="application-list-title">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="application-list-title" className="text-xl font-bold text-slate-900">Your applications</h2>
          {!loading && <span className="text-sm text-slate-500">{applications.length} {applications.length === 1 ? 'application' : 'applications'}</span>}
        </div>
        {loading ? <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Loading your applications...</p>
          : error && applications.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><p className="text-slate-700">Could not load applications.</p><button onClick={loadApplications} className="mt-3 font-bold text-indigo-600">Try again</button></div>
          : applications.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="text-lg font-bold text-slate-800">No applications yet</p><p className="mt-2 text-sm text-slate-500">Add your first opportunity using the form.</p></div>
          : <ul className="space-y-3">{applications.map(application => <li key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0"><span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{readableStatus(application.status)}</span><h3 className="mt-3 truncate text-lg font-bold text-slate-900">{application.jobTitle}</h3><p className="mt-1 text-slate-600">{application.companyName}</p></div>
              <div className="flex shrink-0 gap-2"><button onClick={() => beginEdit(application)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">Edit</button><button onClick={() => remove(application)} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50">Delete</button></div>
            </div>
            <p className="mt-4 text-xs text-slate-400">Added {new Date(application.createdAt).toLocaleDateString()}</p>
          </li>)}</ul>}
      </section>
    </div>
  </main>
}
