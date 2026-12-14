import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteApplication, getApplication, listApplications, updateApplication } from '../api/applications'
import ApplicationDetailsPage from './ApplicationDetailsPage'
import ApplicationsPage from './ApplicationsPage'

const logout = vi.hoisted(() => vi.fn())

vi.mock('../api/applications', () => ({
  listApplications: vi.fn(),
  createApplication: vi.fn(),
  getApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ logout }),
}))

const completeApplication = {
  id: 7,
  companyName: 'Acme',
  jobTitle: 'Platform Engineer',
  status: 'INTERVIEW',
  jobUrl: 'https://example.com/jobs/7',
  jobDescription: 'Build services.\nWork with the team.',
  location: 'Colombo, Sri Lanka',
  employmentType: 'FULL_TIME',
  workArrangement: 'HYBRID',
  salaryRange: 'LKR 250,000–350,000',
  appliedDate: '2026-12-14',
  applicationDeadline: '2026-12-31',
  personalNotes: 'Referred by a colleague.',
  createdAt: '2026-12-14T08:00:00Z',
  updatedAt: '2026-12-14T09:00:00Z',
}

function LocationDisplay() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname}{location.search}</output>
}

function renderDetails(entry = '/applications/7') {
  return render(<MemoryRouter initialEntries={[entry]}>
    <Routes>
      <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
      <Route path="/applications" element={<p>Applications list</p>} />
    </Routes>
    <LocationDisplay />
  </MemoryRouter>)
}

function renderList() {
  return render(<MemoryRouter initialEntries={['/applications']}>
    <ApplicationsPage />
  </MemoryRouter>)
}

describe('ApplicationDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApplication.mockResolvedValue(completeApplication)
    listApplications.mockResolvedValue([])
  })

  it('shows available metadata on list cards without placeholders for missing values', async () => {
    listApplications.mockResolvedValue([
      completeApplication,
      {
        ...completeApplication,
        id: 8,
        companyName: 'Legacy Co',
        jobTitle: 'Legacy Role',
        location: null,
        employmentType: null,
        workArrangement: null,
        appliedDate: null,
      },
    ])
    renderList()

    expect(await screen.findByRole('heading', { name: 'Platform Engineer' })).toBeTruthy()
    const cards = screen.getByRole('list')
    expect(within(cards).getByText('Colombo, Sri Lanka')).toBeTruthy()
    expect(within(cards).getByText('Full Time')).toBeTruthy()
    expect(within(cards).getByText('Hybrid')).toBeTruthy()
    expect(within(cards).getByRole('heading', { name: 'Legacy Role' })).toBeTruthy()
    expect(within(cards).queryByText('Not specified')).toBeNull()
  })

  it('renders complete details and a safe external job link', async () => {
    renderDetails()

    expect(await screen.findByRole('heading', { name: 'Platform Engineer' })).toBeTruthy()
    expect(screen.getByText('Colombo, Sri Lanka')).toBeTruthy()
    expect(screen.getByText('Full Time')).toBeTruthy()
    expect(screen.getByText('Hybrid')).toBeTruthy()
    expect(screen.getByText(/Build services/)).toBeTruthy()
    expect(screen.getByText('Referred by a colleague.')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Open job posting' })
    expect(link.getAttribute('href')).toBe('https://example.com/jobs/7')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('renders legacy applications with null optional fields', async () => {
    getApplication.mockResolvedValue({
      ...completeApplication,
      jobUrl: null,
      jobDescription: null,
      location: null,
      employmentType: null,
      workArrangement: null,
      salaryRange: null,
      appliedDate: null,
      applicationDeadline: null,
      personalNotes: null,
    })
    renderDetails()

    expect(await screen.findByRole('heading', { name: 'Platform Engineer' })).toBeTruthy()
    expect(screen.getAllByText('Not specified').length).toBeGreaterThan(5)
    expect(screen.queryByRole('link', { name: 'Open job posting' })).toBeNull()
  })

  it('prepopulates edit mode and sends null for cleared optional fields', async () => {
    const user = userEvent.setup()
    updateApplication.mockResolvedValue({ ...completeApplication, location: null, jobUrl: null })
    renderDetails('/applications/7?search=engineer&status=INTERVIEW&edit=true')

    expect(await screen.findByRole('heading', { name: 'Edit application' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to applications' }).getAttribute('href'))
      .toBe('/applications?search=engineer&status=INTERVIEW')
    expect(screen.getByLabelText('Company name').value).toBe('Acme')
    await user.clear(screen.getByLabelText('Location'))
    await user.clear(screen.getByLabelText('Job URL'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(updateApplication).toHaveBeenCalledWith('7', expect.objectContaining({
      companyName: 'Acme',
      location: null,
      jobUrl: null,
      employmentType: 'FULL_TIME',
    })))
    expect(await screen.findByText('Application updated.')).toBeTruthy()
    expect(screen.getByTestId('location').textContent)
      .toBe('/applications/7?search=engineer&status=INTERVIEW')
  })

  it('deletes after confirmation and returns to the list', async () => {
    const user = userEvent.setup()
    deleteApplication.mockResolvedValue()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderDetails('/applications/7?workArrangement=REMOTE&sort=company')

    await screen.findByRole('heading', { name: 'Platform Engineer' })
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(deleteApplication).toHaveBeenCalledWith('7'))
    expect(await screen.findByText('Applications list')).toBeTruthy()
    expect(screen.getByTestId('location').textContent)
      .toBe('/applications?workArrangement=REMOTE&sort=company')
  })

  it('shows a not-found error', async () => {
    getApplication.mockRejectedValue({ response: { status: 404, data: { error: 'Application not found' } } })
    renderDetails()

    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Application not found.')
  })

  it('logs out when the API rejects the current token', async () => {
    getApplication.mockRejectedValue({ response: { status: 401 } })
    renderDetails()

    await waitFor(() => expect(logout).toHaveBeenCalled())
  })
})
