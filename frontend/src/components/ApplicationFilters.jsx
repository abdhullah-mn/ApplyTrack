import { employmentTypes, readableValue, statuses, workArrangements } from './ApplicationForm'

export const defaultApplicationFilters = {
  search: '',
  status: '',
  employmentType: '',
  workArrangement: '',
  location: '',
  appliedFrom: '',
  appliedTo: '',
  sort: 'newest',
}

const narrowingFields = [
  'search',
  'status',
  'employmentType',
  'workArrangement',
  'location',
  'appliedFrom',
  'appliedTo',
]

const inputClass = 'mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

export function filtersFromSearchParams(searchParams) {
  return {
    ...defaultApplicationFilters,
    ...Object.fromEntries(Object.keys(defaultApplicationFilters)
      .map(key => [key, searchParams.get(key)])
      .filter(([, value]) => value !== null && value !== '')),
  }
}

export function filtersToApiParams(filters) {
  const params = {}
  narrowingFields.forEach((field) => {
    if (filters[field]?.trim()) params[field] = filters[field].trim()
  })
  if (filters.sort && filters.sort !== 'newest') params.sort = filters.sort
  return params
}

export function hasNarrowingFilters(filters) {
  return narrowingFields.some(field => Boolean(filters[field]?.trim()))
}

export function hasChangedFilters(filters) {
  return hasNarrowingFilters(filters) || filters.sort !== 'newest'
}

export function applicationDateRangeError(filters) {
  if (filters.appliedFrom && filters.appliedTo && filters.appliedFrom > filters.appliedTo) {
    return 'Applied from must be on or before applied to.'
  }
  return ''
}

function Input({ label, ...props }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}
    <input {...props} className={inputClass} />
  </label>
}

function Select({ label, children, ...props }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}
    <select {...props} className={inputClass}>{children}</select>
  </label>
}

export default function ApplicationFilters({ filters, searchValue, onSearchChange, onFilterChange, onClear }) {
  const dateError = applicationDateRangeError(filters)

  return <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="application-filters-title">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 id="application-filters-title" className="font-bold text-slate-900">Search and filters</h3>
        <p className="mt-1 text-sm text-slate-500">Narrow your applications without losing your place.</p>
      </div>
      <button type="button" onClick={onClear} disabled={!hasChangedFilters(filters) && !searchValue}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
        Clear filters
      </button>
    </div>

    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2">
        <Input label="Search company or job title" type="search" maxLength={150} value={searchValue}
          onChange={event => onSearchChange(event.target.value)} placeholder="e.g. platform engineer" />
      </div>
      <Input label="Location" maxLength={150} value={filters.location}
        onChange={event => onFilterChange('location', event.target.value)} placeholder="e.g. Colombo" />
      <Select label="Status" value={filters.status} onChange={event => onFilterChange('status', event.target.value)}>
        <option value="">All statuses</option>
        {statuses.map(status => <option key={status} value={status}>{readableValue(status)}</option>)}
      </Select>
      <Select label="Employment type" value={filters.employmentType} onChange={event => onFilterChange('employmentType', event.target.value)}>
        <option value="">All employment types</option>
        {employmentTypes.map(type => <option key={type} value={type}>{readableValue(type)}</option>)}
      </Select>
      <Select label="Work arrangement" value={filters.workArrangement} onChange={event => onFilterChange('workArrangement', event.target.value)}>
        <option value="">All arrangements</option>
        {workArrangements.map(arrangement => <option key={arrangement} value={arrangement}>{readableValue(arrangement)}</option>)}
      </Select>
      <Input label="Applied from" type="date" max={filters.appliedTo || undefined} value={filters.appliedFrom}
        onChange={event => onFilterChange('appliedFrom', event.target.value)} />
      <Input label="Applied to" type="date" min={filters.appliedFrom || undefined} value={filters.appliedTo}
        onChange={event => onFilterChange('appliedTo', event.target.value)} />
      <Select label="Sort by" value={filters.sort} onChange={event => onFilterChange('sort', event.target.value)}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="company">Company name</option>
      </Select>
    </div>
    {dateError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{dateError}</p>}
  </section>
}
