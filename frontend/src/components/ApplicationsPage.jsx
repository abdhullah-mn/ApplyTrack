import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createApplication, deleteApplication, listApplications } from '../api/applications'
import { useAuth } from '../auth/AuthContext'
import ApplicationFilters, {
  applicationDateRangeError,
  filtersFromSearchParams,
  filtersToApiParams,
  hasNarrowingFilters,
} from './ApplicationFilters'
import ApplicationForm, { blankApplication, readableValue } from './ApplicationForm'

function friendlyError(error) {
  const data = error.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.error || data?.message || 'Could not complete that request. Please try again.'
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString()
}

function isCanceled(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError' || error?.name === 'AbortError'
}

export default function ApplicationsPage() {
  const { user, logout } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryString = searchParams.toString()
  const filters = useMemo(() => filtersFromSearchParams(new URLSearchParams(queryString)), [queryString])
  const apiParams = useMemo(() => filtersToApiParams(filters), [filters])
  const apiQueryKey = JSON.stringify(apiParams)
  const dateError = applicationDateRangeError(filters)
  const filtersActive = hasNarrowingFilters(filters)
  const [searchValue, setSearchValue] = useState(filters.search)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [formKey, setFormKey] = useState(0)
  const [reloadVersion, setReloadVersion] = useState(0)
  const latestRequest = useRef(0)

  useEffect(() => { setSearchValue(filters.search) }, [filters.search])

  useEffect(() => {
    if (searchValue === filters.search) return undefined
    const timeout = window.setTimeout(() => {
      const next = new URLSearchParams(queryString)
      const normalizedSearch = searchValue.trim()
      if (normalizedSearch) next.set('search', normalizedSearch)
      else next.delete('search')
      setSearchParams(next, { replace: true })
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [filters.search, queryString, searchValue, setSearchParams])

  useEffect(() => {
    const requestId = latestRequest.current + 1
    latestRequest.current = requestId
    const controller = new AbortController()

    if (dateError) {
      setApplications([])
      setLoadError('')
      setLoading(false)
      return () => controller.abort()
    }

    setLoading(true)
    setLoadError('')
    setApplications([])
    listApplications(apiParams, { signal: controller.signal })
      .then(result => {
        if (latestRequest.current === requestId) setApplications(result)
      })
      .catch(requestError => {
        if (latestRequest.current !== requestId || isCanceled(requestError)) return
        if (requestError.response?.status === 401) logout()
        else setLoadError(friendlyError(requestError))
      })
      .finally(() => {
        if (latestRequest.current === requestId) setLoading(false)
      })

    return () => {
      controller.abort()
      if (latestRequest.current === requestId) latestRequest.current += 1
    }
  }, [apiQueryKey, dateError, reloadVersion, logout])

  function updateFilter(field, value) {
    const next = new URLSearchParams(queryString)
    if (!value || (field === 'sort' && value === 'newest')) next.delete(field)
    else next.set(field, value)
    setSearchParams(next, { replace: true })
  }

  function clearFilters() {
    setSearchValue('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  function detailPath(id, edit = false) {
    const next = new URLSearchParams(queryString)
    if (edit) next.set('edit', 'true')
    else next.delete('edit')
    const suffix = next.toString()
    return `/applications/${id}${suffix ? `?${suffix}` : ''}`
  }

  async function submit(payload) {
    setFormError('')
    setNotice('')
    setSaving(true)
    try {
      await createApplication(payload)
      setNotice('Application added.')
      setFormKey(current => current + 1)
      setReloadVersion(current => current + 1)
    } catch (requestError) {
      if (requestError.response?.status === 401) logout()
      else setFormError(friendlyError(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function remove(application) {
    if (!window.confirm(`Delete the ${application.jobTitle} application at ${application.companyName}?`)) return
    setLoadError('')
    setNotice('')
    setDeletingId(application.id)
    try {
      await deleteApplication(application.id)
      setApplications(current => current.filter(item => item.id !== application.id))
      setNotice('Application deleted.')
    } catch (requestError) {
      if (requestError.response?.status === 401) logout()
      else setLoadError(friendlyError(requestError))
    } finally {
      setDeletingId(null)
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

    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-slate-900">Add an application</h2>
      <p className="mt-1 text-sm text-slate-500">Company and job title are required. Add as much extra detail as is useful.</p>
      {formError && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{formError}</p>}
      {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
      <ApplicationForm key={formKey} initialValues={blankApplication} onSubmit={submit} submitting={saving} submitLabel="Add application" />
    </section>

    <section className="mt-10" aria-labelledby="application-list-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 id="application-list-title" className="text-xl font-bold text-slate-900">Your applications</h2>
        {!loading && !loadError && <span className="text-sm text-slate-500">{applications.length} {filtersActive ? (applications.length === 1 ? 'match' : 'matches') : (applications.length === 1 ? 'application' : 'applications')}</span>}
      </div>
      <ApplicationFilters filters={filters} searchValue={searchValue} onSearchChange={setSearchValue}
        onFilterChange={updateFilter} onClear={clearFilters} />
      {loadError && applications.length > 0 && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>}
      {loading ? <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Loading your applications...</p>
        : dateError ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Correct the applied date range to load results.</div>
        : loadError && applications.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><p role="alert" className="text-slate-700">{loadError}</p>{!dateError && <button onClick={() => setReloadVersion(current => current + 1)} className="mt-3 font-bold text-indigo-600">Try again</button>}</div>
        : applications.length === 0 && filtersActive ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="text-lg font-bold text-slate-800">No matching applications</p><p className="mt-2 text-sm text-slate-500">Try adjusting or clearing your filters.</p><button onClick={clearFilters} className="mt-4 font-bold text-indigo-600 hover:text-indigo-700">Clear filters</button></div>
        : applications.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="text-lg font-bold text-slate-800">No applications yet</p><p className="mt-2 text-sm text-slate-500">Add your first opportunity using the form.</p></div>
        : <ul className="space-y-3">{applications.map(application => <li key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{readableValue(application.status)}</span>
              <h3 className="mt-3 truncate text-lg font-bold text-slate-900">{application.jobTitle}</h3>
              <p className="mt-1 text-slate-600">{application.companyName}</p>
              {(application.location || application.employmentType || application.workArrangement || application.appliedDate) && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                {application.location && <span>{application.location}</span>}
                {application.employmentType && <span>{readableValue(application.employmentType)}</span>}
                {application.workArrangement && <span>{readableValue(application.workArrangement)}</span>}
                {application.appliedDate && <span>Applied {formatDate(application.appliedDate)}</span>}
              </div>}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link to={detailPath(application.id)} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50">View details</Link>
              <Link to={detailPath(application.id, true)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">Edit</Link>
              <button disabled={deletingId === application.id} onClick={() => remove(application)} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">{deletingId === application.id ? 'Deleting...' : 'Delete'}</button>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">Added {new Date(application.createdAt).toLocaleDateString()}</p>
        </li>)}</ul>}
    </section>
  </main>
}
