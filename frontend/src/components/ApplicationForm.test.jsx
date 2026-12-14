import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ApplicationForm, { applicationPayload, blankApplication } from './ApplicationForm'

describe('ApplicationForm', () => {
  it('submits trimmed required values and nulls for empty optional values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ApplicationForm initialValues={blankApplication} onSubmit={onSubmit} submitLabel="Add application" />)

    await user.type(screen.getByLabelText('Company name'), '  Acme  ')
    await user.type(screen.getByLabelText('Job title'), '  Engineer  ')
    await user.type(screen.getByLabelText('Job URL'), 'https://example.com/jobs/1')
    await user.selectOptions(screen.getByLabelText('Employment type'), 'FULL_TIME')
    await user.selectOptions(screen.getByLabelText('Work arrangement'), 'REMOTE')
    await user.click(screen.getByRole('button', { name: 'Add application' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      companyName: 'Acme',
      jobTitle: 'Engineer',
      jobUrl: 'https://example.com/jobs/1',
      employmentType: 'FULL_TIME',
      workArrangement: 'REMOTE',
      location: null,
      personalNotes: null,
    }))
  })

  it('prepopulates existing values and exposes the backend validation limits', () => {
    render(<ApplicationForm initialValues={{
      ...blankApplication,
      companyName: 'Acme',
      jobTitle: 'Engineer',
      location: 'Colombo',
      jobDescription: 'Build reliable services.',
    }} onSubmit={() => {}} />)

    expect(screen.getByLabelText('Company name').value).toBe('Acme')
    expect(screen.getByLabelText('Location').value).toBe('Colombo')
    expect(screen.getByLabelText('Company name').required).toBe(true)
    expect(screen.getByLabelText('Job title').required).toBe(true)
    expect(screen.getByLabelText('Job URL').maxLength).toBe(2048)
    expect(screen.getByLabelText('Location').maxLength).toBe(150)
    expect(screen.getByLabelText('Salary range').maxLength).toBe(100)
    expect(screen.getByLabelText('Job description').maxLength).toBe(10000)
    expect(screen.getByLabelText('Personal notes').maxLength).toBe(5000)
  })

  it('normalizes whitespace-only optional values without altering multiline content', () => {
    expect(applicationPayload({
      ...blankApplication,
      companyName: ' Acme ',
      jobTitle: ' Engineer ',
      location: '   ',
      jobDescription: ' First line\nSecond line ',
    })).toEqual(expect.objectContaining({
      companyName: 'Acme',
      jobTitle: 'Engineer',
      location: null,
      jobDescription: 'First line\nSecond line',
    }))
  })
})
