import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Regression: sharing once gave no feedback, then the same "Copied!" for both actions.
// The Share button must name which thing was copied, then revert after 1.5 s.

vi.mock('posthog-js/react', () => ({ usePostHog: () => null, useFeatureFlagVariantKey: () => null }))

const { default: CalculatorPage } = await import('../../page')

async function choose(item: RegExp) {
  const user = userEvent.setup()
  render(<CalculatorPage />)
  await user.click(screen.getByRole('button', { name: 'Share' }))
  await user.click(screen.getByRole('button', { name: item }))
}

describe('Share menu', () => {
  it.each([
    [/^Copy link/, 'Link copied'],
    [/^Copy summary/, 'Summary copied'],
  ])('%s reports "%s" and then reverts', async (item, label) => {
    await choose(item)
    expect(await screen.findByRole('button', { name: label })).toBeInTheDocument()
    await screen.findByRole('button', { name: 'Share' }, { timeout: 2500 })
  }, 4000)

  it('Email opens a mailto draft carrying the summary and link', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    await choose(/^Email/)
    const href = decodeURIComponent(String(open.mock.calls[0][0]))
    expect(href).toMatch(/^mailto:\?subject=/)
    expect(href).toContain('Open this model:')
    expect(href).toContain('model=')
  })

  it('closes on Escape', async () => {
    const user = userEvent.setup()
    render(<CalculatorPage />)
    await user.click(screen.getByRole('button', { name: 'Share' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: /^Copy link/ })).toBeNull()
  })
})
