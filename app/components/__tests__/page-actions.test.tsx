import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Regression: sharing once gave no feedback, then the same "Copied!" for both actions.

vi.mock('posthog-js/react', () => ({ usePostHog: () => null, useFeatureFlagVariantKey: () => null }))

const { default: CalculatorPage } = await import('../../page')

async function choose(item: RegExp) {
  const user = userEvent.setup()
  render(<CalculatorPage />)
  await user.click(screen.getByRole('button', { name: 'Share' }))
  await user.click(screen.getByRole('menuitem', { name: item }))
  return user
}

describe('Share menu', () => {
  it('Copy link writes a short link and says so', async () => {
    await choose(/^Copy link/)
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toMatch(/\?s=tf$/)
  })

  it('Copy summary previews the text before copying it', async () => {
    const user = await choose(/^Copy summary/)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/MedAxis AI Funding Summary/)).toBeInTheDocument()
    expect(within(dialog).getByRole('link')).toHaveAttribute('href', expect.stringContaining('?s=tf'))
    await user.click(within(dialog).getByRole('button', { name: 'Copy text' }))
    expect(await within(dialog).findByRole('button', { name: 'Summary copied' })).toBeInTheDocument()
  })

  it('Email opens a mailto draft carrying the summary and link', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const user = await choose(/^Email summary/)
    await user.click(screen.getByRole('button', { name: 'Open email draft' }))
    const href = decodeURIComponent(String(open.mock.calls[0][0]))
    expect(href).toMatch(/^mailto:\?subject=/)
    expect(href).toContain('Open the full numbers:')
    expect(href).toContain('?s=')
  })
})

describe('Load example', () => {
  it('loads straight away when nothing has been entered', async () => {
    const user = userEvent.setup()
    render(<CalculatorPage />)
    await user.click(screen.getByRole('button', { name: /Load typical/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getAllByLabelText('Amount')).toHaveLength(4)
  })

  it('asks first, and keeps the entries if declined', async () => {
    const user = userEvent.setup()
    render(<CalculatorPage />)
    await user.click(screen.getByRole('button', { name: /Add funding source/ }))
    await user.click(screen.getByRole('button', { name: /Load typical/ }))
    await user.click(screen.getByRole('button', { name: 'Keep my numbers' }))
    expect(screen.getAllByLabelText('Amount')).toHaveLength(1)
  })
})
