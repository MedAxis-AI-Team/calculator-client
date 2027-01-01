import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MilestoneSection from '../../features/runway/MilestoneSection'
import { calculateRunway } from '../../lib/calculations'
import { INITIAL_STATE } from '../../lib/reducer'
import type { RunwayState } from '../../lib/types'

function renderSection(overrides: Partial<RunwayState> = {}, onOpen = vi.fn()) {
  const runway = { ...INITIAL_STATE.runway, ...overrides }
  const props = { result: calculateRunway(runway), currency: 'USD' as const, dispatch: vi.fn(), onOpen }
  const view = render(<MilestoneSection runway={runway} {...props} />)
  const rerender = (next: Partial<RunwayState>) => {
    const r = { ...runway, ...next }
    view.rerender(<MilestoneSection runway={r} {...props} result={calculateRunway(r)} />)
  }
  const isOpen = () => view.container.querySelector('.milestone-section')!.getAttribute('data-state') === 'open'
  return { isOpen, rerender, onOpen }
}

describe('MilestoneSection', () => {
  it('is closed by default', () => {
    expect(renderSection().isOpen()).toBe(false)
  })

  it('opens automatically when a milestone is already set', () => {
    expect(renderSection({ milestoneMonth: 12 }).isOpen()).toBe(true)
  })

  it('opens when a milestone arrives after mount (shared link hydration) without tracking', () => {
    const { isOpen, rerender, onOpen } = renderSection()
    rerender({ milestoneMonth: 12 })
    expect(isOpen()).toBe(true)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('tracks a founder opening it, not closing it', () => {
    const { onOpen } = renderSection()
    const summary = screen.getByText(/Will your cash reach your next milestone/)
    fireEvent.click(summary)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('shows the milestone card with bridge wording', () => {
    renderSection({ milestoneMonth: 12, exactReceiptMonth: 11 })
    expect(screen.getByText('Cash at your milestone (month 12)')).toBeInTheDocument()
    expect(screen.getByText('$140K still needed')).toBeInTheDocument()
    expect(screen.getByText(/With a \$95K bridge/)).toBeInTheDocument()
    expect(screen.getByText(/Conditional on raising the bridge/)).toBeInTheDocument()
  })

  it('hides the card when net burn is not positive', () => {
    renderSection({ milestoneMonth: 12, monthlyInflows: 45_000 })
    expect(screen.queryByText(/Cash at your milestone/)).toBeNull()
  })
})
