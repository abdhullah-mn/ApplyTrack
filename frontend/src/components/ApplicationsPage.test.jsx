import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listApplications } from '../api/applications'
import ApplicationsPage from './ApplicationsPage'

const logout = vi.hoisted(() => vi.fn())

vi.mock('../api/applications', () => ({
  listApplications: vi.fn(),
  createApplication: vi.fn(),
  deleteApplication: vi.fn(),
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Ari' }, logout }),
}))

const application = {
  id: 7,
  companyName: 'Acme',
  jobTitle: 'Platform Engineer',
  status: 'INTERVIEW',
  location: 'Colombo',
  employmentType: 'FULL_TIME',
  workArrangement: 'HYBRID',
  appliedDate: '2026-12-14',
  createdAt: '2026-12-14T08:00:00Z',
}

function LocationDisplay() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname}{location.search}</output>
}

function renderPage(entry = '/applications') {
  return render(<MemoryRouter initialEntries={[entry]}>
    <ApplicationsPage />
    <LocationDisplay />
  </MemoryRouter>)
}

function filterControls() {
  return within(screen.getByRole('heading', { name: 'Search and filters' }).closest('section'))
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

describe('ApplicationsPage search and filters', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listApplications.mockResolvedValue([])
  })

  afterEach(() => vi.useRealTimers())

  it('initializes controls from the URL and sends combined server parameters', async () => {
    listApplications.mockResolvedValue([application])
    renderPage('/applications?status=INTERVIEW&employmentType=FULL_TIME&workArrangement=HYBRID&location=Colombo&appliedFrom=2026-01-01&appliedTo=2026-12-31&sort=company')

    expect(filterControls().getByLabelText('Status').value).toBe('INTERVIEW')
    expect(filterControls().getByLabelText('Employment type').value).toBe('FULL_TIME')
    expect(filterControls().getByLabelText('Work arrangement').value).toBe('HYBRID')
    expect(filterControls().getByLabelText('Location').value).toBe('Colombo')
    expect(filterControls().getByLabelText('Sort by').value).toBe('company')
    await waitFor(() => expect(listApplications).toHaveBeenCalledWith({
      status: 'INTERVIEW',
      employmentType: 'FULL_TIME',
      workArrangement: 'HYBRID',
      location: 'Colombo',
      appliedFrom: '2026-01-01',
      appliedTo: '2026-12-31',
      sort: 'company',
    }, { signal: expect.any(AbortSignal) }))
    expect(await screen.findByRole('heading', { name: 'Platform Engineer' })).toBeTruthy()
  })

  it('debounces search for 300 milliseconds and stores it in the URL', async () => {
    vi.useFakeTimers()
    renderPage()
    await act(async () => {})
    expect(listApplications).toHaveBeenCalledTimes(1)

    fireEvent.change(filterControls().getByLabelText('Search company or job title'), { target: { value: 'engineer' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(299) })
    expect(listApplications).toHaveBeenCalledTimes(1)
    await act(async () => { await vi.advanceTimersByTimeAsync(1) })

    expect(listApplications).toHaveBeenLastCalledWith(
      { search: 'engineer' }, { signal: expect.any(AbortSignal) })
    expect(screen.getByTestId('location').textContent).toBe('/applications?search=engineer')
  })

  it('updates combined controls immediately and clears them back to newest', async () => {
    const user = userEvent.setup()
    listApplications.mockResolvedValue([application])
    renderPage()
    await screen.findByRole('heading', { name: 'Platform Engineer' })

    await user.selectOptions(filterControls().getByLabelText('Status'), 'INTERVIEW')
    await user.selectOptions(filterControls().getByLabelText('Employment type'), 'FULL_TIME')
    await user.selectOptions(filterControls().getByLabelText('Work arrangement'), 'REMOTE')
    await user.type(filterControls().getByLabelText('Location'), 'Colombo')
    fireEvent.change(filterControls().getByLabelText('Applied to'), { target: { value: '2026-12-31' } })
    fireEvent.change(filterControls().getByLabelText('Applied from'), { target: { value: '2026-01-01' } })
    await user.selectOptions(filterControls().getByLabelText('Sort by'), 'oldest')

    await waitFor(() => expect(listApplications).toHaveBeenLastCalledWith({
      status: 'INTERVIEW',
      employmentType: 'FULL_TIME',
      workArrangement: 'REMOTE',
      location: 'Colombo',
      appliedFrom: '2026-01-01',
      appliedTo: '2026-12-31',
      sort: 'oldest',
    }, { signal: expect.any(AbortSignal) }))

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    await waitFor(() => expect(listApplications).toHaveBeenLastCalledWith(
      {}, { signal: expect.any(AbortSignal) }))
    expect(filterControls().getByLabelText('Sort by').value).toBe('newest')
    expect(screen.getByTestId('location').textContent).toBe('/applications')
  })

  it('aborts obsolete requests and ignores their late responses', async () => {
    const user = userEvent.setup()
    const first = deferred()
    const second = deferred()
    let firstSignal
    listApplications
      .mockImplementationOnce((_params, options) => {
        firstSignal = options.signal
        return first.promise
      })
      .mockImplementationOnce(() => second.promise)
    renderPage()
    await waitFor(() => expect(listApplications).toHaveBeenCalledTimes(1))

    await user.selectOptions(filterControls().getByLabelText('Status'), 'INTERVIEW')
    await waitFor(() => expect(listApplications).toHaveBeenCalledTimes(2))
    expect(firstSignal.aborted).toBe(true)

    await act(async () => second.resolve([{ ...application, id: 8, companyName: 'Newest response' }]))
    expect(await screen.findByText('Newest response')).toBeTruthy()
    await act(async () => first.resolve([{ ...application, id: 9, companyName: 'Stale response' }]))
    expect(screen.queryByText('Stale response')).toBeNull()
    expect(screen.getByText('Newest response')).toBeTruthy()
  })

  it('does not request an invalid local date range', async () => {
    renderPage('/applications?appliedFrom=2026-12-31&appliedTo=2026-01-01')

    expect(await screen.findByText('Applied from must be on or before applied to.')).toBeTruthy()
    expect(listApplications).not.toHaveBeenCalled()
  })

  it('distinguishes no applications, no matches, and retryable errors', async () => {
    const firstRender = renderPage()
    expect(await screen.findByText('No applications yet')).toBeTruthy()
    firstRender.unmount()

    renderPage('/applications?status=OFFER')
    expect(await screen.findByText('No matching applications')).toBeTruthy()
  })

  it('shows a retry action for request failures and preserves filters in detail links', async () => {
    listApplications.mockRejectedValueOnce({ response: { status: 500, data: { error: 'Search unavailable' } } })
    const firstRender = renderPage('/applications?status=INTERVIEW')
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Search unavailable')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
    firstRender.unmount()

    listApplications.mockResolvedValue([application])
    renderPage('/applications?status=INTERVIEW&sort=company')
    const viewLink = await screen.findByRole('link', { name: 'View details' })
    const editLink = screen.getByRole('link', { name: 'Edit' })
    expect(viewLink.getAttribute('href')).toBe('/applications/7?status=INTERVIEW&sort=company')
    expect(editLink.getAttribute('href')).toBe('/applications/7?status=INTERVIEW&sort=company&edit=true')
  })

  it('cancels the active request when the page unmounts', async () => {
    const pending = deferred()
    let signal
    listApplications.mockImplementationOnce((_params, options) => {
      signal = options.signal
      return pending.promise
    })
    const view = renderPage()
    await waitFor(() => expect(listApplications).toHaveBeenCalled())
    expect(screen.getByText('Loading your applications...')).toBeTruthy()

    view.unmount()
    expect(signal.aborted).toBe(true)
  })
})
