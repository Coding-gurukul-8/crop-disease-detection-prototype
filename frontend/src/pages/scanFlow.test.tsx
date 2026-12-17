import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import NewScan from '@/pages/NewScan'
import Result from '@/pages/Result'
import { useAuthStore } from '@/store/authStore'
import { makeImage, signInDemo, stubImagePipeline } from '@/test/helpers'

function renderScanFlow() {
  return render(
    <MemoryRouter initialEntries={['/scan']}>
      <Routes>
        <Route path="/scan" element={<NewScan />} />
        <Route path="/scan/result/:id" element={<Result />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Scan to Result (integration, mock API)', () => {
  beforeEach(async () => {
    stubImagePipeline()
    useAuthStore.getState().logout()
    await signInDemo()
  })

  it('uploads a file, analyses it and lands on a result page for that disease', async () => {
    const { container } = renderScanFlow()
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(input).not.toBeNull()
    await userEvent.upload(input as HTMLInputElement, makeImage('tomato_late_blight.jpg'))

    await userEvent.click(await screen.findByRole('button', { name: /^review/i }))
    await userEvent.click(await screen.findByRole('button', { name: 'Analyze' }))

    const heading = await screen.findByRole('heading', { level: 1, name: /late blight/i }, { timeout: 25_000 })
    expect(heading).toBeInTheDocument()
    expect(await screen.findByText('Was this correct?')).toBeInTheDocument()
  }, 40_000)

  it('rejects a non-image file with a message and does not enable Review', async () => {
    const { container } = renderScanFlow()
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')
    const pdf = new File(['%PDF'], 'notes.pdf', { type: 'application/pdf' })
    // applyAccept is off so the browser-level accept filter does not hide the app's own validation.
    await userEvent.setup({ applyAccept: false }).upload(input as HTMLInputElement, pdf)
    expect((await screen.findAllByText(/JPEG, PNG,? or WEBP/i)).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /^review/i })).toBeDisabled()
  })
})
