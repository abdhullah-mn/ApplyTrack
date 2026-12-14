import { useEffect, useState } from 'react'

export const statuses = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED']
export const employmentTypes = ['INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE']
export const workArrangements = ['REMOTE', 'HYBRID', 'ON_SITE']

export const blankApplication = {
  companyName: '',
  jobTitle: '',
  status: 'APPLIED',
  jobUrl: '',
  jobDescription: '',
  location: '',
  employmentType: '',
  workArrangement: '',
  salaryRange: '',
  appliedDate: '',
  applicationDeadline: '',
  personalNotes: '',
}

const optionalFields = [
  'jobUrl',
  'jobDescription',
  'location',
  'employmentType',
  'workArrangement',
  'salaryRange',
  'appliedDate',
  'applicationDeadline',
  'personalNotes',
]

const inputClass = 'mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

export function readableValue(value) {
  return value.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

export function applicationToForm(application = {}) {
  return Object.fromEntries(Object.entries(blankApplication).map(([key, fallback]) => [key, application[key] ?? fallback]))
}

export function applicationPayload(values) {
  const payload = {
    ...values,
    companyName: values.companyName.trim(),
    jobTitle: values.jobTitle.trim(),
  }
  optionalFields.forEach((field) => {
    const value = values[field]
    payload[field] = typeof value === 'string' && value.trim() !== '' ? value.trim() : null
  })
  return payload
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

function Textarea({ label, ...props }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}
    <textarea {...props} className={`${inputClass} min-h-32 resize-y`} />
  </label>
}

export default function ApplicationForm({ initialValues = blankApplication, onSubmit, onCancel, submitting = false, submitLabel = 'Save application' }) {
  const [values, setValues] = useState(() => applicationToForm(initialValues))

  useEffect(() => { setValues(applicationToForm(initialValues)) }, [initialValues])

  function update(field) {
    return event => setValues(current => ({ ...current, [field]: event.target.value }))
  }

  function submit(event) {
    event.preventDefault()
    onSubmit(applicationPayload(values))
  }

  return <form className="mt-6 space-y-7" onSubmit={submit}>
    <fieldset disabled={submitting} className="space-y-7 disabled:opacity-70">
      <section aria-labelledby="core-fields-title">
        <h3 id="core-fields-title" className="text-sm font-bold uppercase tracking-[.14em] text-indigo-600">Core information</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Input label="Company name" required maxLength={150} value={values.companyName} onChange={update('companyName')} placeholder="e.g. Acme Inc." />
          <Input label="Job title" required maxLength={150} value={values.jobTitle} onChange={update('jobTitle')} placeholder="e.g. Software Engineer" />
          <Select label="Status" value={values.status} onChange={update('status')}>
            {statuses.map(status => <option key={status} value={status}>{readableValue(status)}</option>)}
          </Select>
        </div>
      </section>

      <section aria-labelledby="job-fields-title">
        <h3 id="job-fields-title" className="text-sm font-bold uppercase tracking-[.14em] text-indigo-600">Job details</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Input label="Job URL" type="url" maxLength={2048} value={values.jobUrl} onChange={update('jobUrl')} placeholder="https://example.com/jobs/123" />
          <Input label="Location" maxLength={150} value={values.location} onChange={update('location')} placeholder="e.g. Colombo, Sri Lanka" />
          <Input label="Salary range" maxLength={100} value={values.salaryRange} onChange={update('salaryRange')} placeholder="e.g. LKR 250,000–350,000" />
          <Select label="Employment type" value={values.employmentType} onChange={update('employmentType')}>
            <option value="">Not specified</option>
            {employmentTypes.map(type => <option key={type} value={type}>{readableValue(type)}</option>)}
          </Select>
          <Select label="Work arrangement" value={values.workArrangement} onChange={update('workArrangement')}>
            <option value="">Not specified</option>
            {workArrangements.map(arrangement => <option key={arrangement} value={arrangement}>{readableValue(arrangement)}</option>)}
          </Select>
        </div>
      </section>

      <section aria-labelledby="date-fields-title">
        <h3 id="date-fields-title" className="text-sm font-bold uppercase tracking-[.14em] text-indigo-600">Dates</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Input label="Applied date" type="date" value={values.appliedDate} onChange={update('appliedDate')} />
          <Input label="Application deadline" type="date" value={values.applicationDeadline} onChange={update('applicationDeadline')} />
        </div>
      </section>

      <section aria-labelledby="additional-fields-title">
        <h3 id="additional-fields-title" className="text-sm font-bold uppercase tracking-[.14em] text-indigo-600">Additional information</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Textarea label="Job description" maxLength={10000} value={values.jobDescription} onChange={update('jobDescription')} placeholder="Paste or summarize the role description" />
          <Textarea label="Personal notes" maxLength={5000} value={values.personalNotes} onChange={update('personalNotes')} placeholder="Interview preparation, contacts, or follow-up notes" />
        </div>
      </section>
    </fieldset>

    <div className="flex flex-wrap justify-end gap-3">
      {onCancel && <button type="button" onClick={onCancel} disabled={submitting} className="rounded-xl border border-slate-300 px-5 py-3 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button>}
      <button disabled={submitting} className="rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
        {submitting ? 'Saving...' : submitLabel}
      </button>
    </div>
  </form>
}
