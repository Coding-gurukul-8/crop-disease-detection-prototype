import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import FeedbackControl from '@/components/FeedbackControl'
import Select from '@/components/ui/Select'
import { useAuthStore } from '@/store/authStore'
import { createScan, signInDemo, stubImagePipeline } from '@/test/helpers'

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
]

function Harness({ onPick }: { onPick?: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <Select
      label="Crop"
      placeholder="Pick one"
      value={value}
      onChange={(next) => {
        setValue(next)
        onPick?.(next)
      }}
      options={OPTIONS}
    />
  )
}

describe('Select (keyboard)', () => {
  it('opens with ArrowDown, moves with arrows and selects with Enter', async () => {
    const picks: string[] = []
    render(<Harness onPick={(v) => picks.push(v)} />)
    const trigger = screen.getByRole('button', { name: /pick one/i })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox', { name: 'Crop' })).toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(picks).toEqual(['banana'])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveTextContent('Banana')
    expect(trigger).toHaveFocus()
  })

  it('supports Home and End and marks the active option via aria-activedescendant', async () => {
    render(<Harness />)
    screen.getByRole('button', { name: /pick one/i }).focus()
    await userEvent.keyboard('{ArrowDown}{End}')
    const listbox = screen.getByRole('listbox')
    const cherry = screen.getByRole('option', { name: 'Cherry' })
    expect(listbox).toHaveAttribute('aria-activedescendant', cherry.id)
    await userEvent.keyboard('{Home}')
    expect(listbox).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Apple' }).id)
  })

  it('closes on Escape without changing the value and returns focus to the trigger', async () => {
    const picks: string[] = []
    render(<Harness onPick={(v) => picks.push(v)} />)
    const trigger = screen.getByRole('button', { name: /pick one/i })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(picks).toEqual([])
    expect(trigger).toHaveFocus()
  })

  it('jumps to an option by typing its first letter', async () => {
    render(<Harness />)
    screen.getByRole('button', { name: /pick one/i }).focus()
    await userEvent.keyboard('{ArrowDown}c')
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Cherry' }).id)
  })
})

describe('FeedbackControl', () => {
  beforeEach(async () => {
    stubImagePipeline()
    useAuthStore.getState().logout()
    await signInDemo()
  })

  it('replaces the question with a thank-you after "Yes"', async () => {
    const scan = await createScan('tomato.jpg')
    render(<FeedbackControl predictionId={scan.id} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect((await screen.findAllByText('Thanks for the feedback!')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Yes' })).not.toBeInTheDocument()
  })

  it('locks the control when the API answers 409 (feedback already given)', async () => {
    const scan = await createScan('tomato.jpg')
    const first = render(<FeedbackControl predictionId={scan.id} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
    await screen.findByText('Thanks for the feedback!')
    first.unmount()

    // A fresh instance (as after a reload) tries again and gets the 409.
    render(<FeedbackControl predictionId={scan.id} />)
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect(await screen.findByText("You've already given feedback for this scan")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Yes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'No' })).not.toBeInTheDocument()
  })

  it('opens the correction form on "No" and goes back on Cancel', async () => {
    const scan = await createScan('tomato.jpg')
    render(<FeedbackControl predictionId={scan.id} />)
    await userEvent.click(screen.getByRole('button', { name: 'No' }))
    expect(screen.getByLabelText(/comment/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Yes' })).toBeInTheDocument())
  })
})
