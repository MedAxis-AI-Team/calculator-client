import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useShareActions } from '../useShareActions'
import { INITIAL_STATE } from '../../lib/reducer'

vi.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture: vi.fn() }) }))

describe('useShareActions', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
      writable: true,
    })
    window.history.replaceState(null, '', '/')
  })

  it('starts with nothing copied', () => {
    const { result } = renderHook(() => useShareActions(INITIAL_STATE))
    expect(result.current.copied).toBeNull()
  })

  it('handleShare writes encoded URL to clipboard and reports what was copied', async () => {
    const { result } = renderHook(() => useShareActions(INITIAL_STATE))

    await act(async () => { await result.current.handleShare() })

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('?s=tf'),
    )
    expect(result.current.copied).toBe('link')
  })

  it('handleCopySummary writes text to clipboard and reports what was copied', async () => {
    const { result } = renderHook(() => useShareActions(INITIAL_STATE))

    await act(async () => { await result.current.handleCopySummary() })

    expect(navigator.clipboard.writeText).toHaveBeenCalled()
    expect(result.current.copied).toBe('summary')
  })

  it('offers the link for manual copying when the clipboard is refused', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'))

    const { result } = renderHook(() => useShareActions(INITIAL_STATE))
    await act(async () => { await result.current.handleShare() })

    expect(result.current.manualCopy).toContain('?s=tf')
    expect(result.current.copied).toBeNull()
  })
})
