import { useRef, useState } from 'react'
import { usePostHog } from 'posthog-js/react'
import type { AppState } from '../lib/types'
import { aggregateSources, calculateFundingMix, calculateRunway, generateCopySummary } from '../lib/calculations'
import { encodeShareCode } from '../lib/shareCode'
import { isCompanyDirty, isRunwayDirty } from '../lib/reducer'

export type Copied = 'link' | 'summary' | null

export function useShareActions(state: AppState) {
  const [copied, setCopied] = useState<Copied>(null)
  /** Text the founder has to copy by hand because the clipboard was refused */
  const [manualCopy, setManualCopy] = useState<string | null>(null)
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const posthog = usePostHog()

  function shareUrl(): string {
    const { origin, pathname } = window.location
    return `${origin}${pathname}?s=${encodeShareCode(state)}`
  }

  function summaryText(): string {
    const hasFunding = state.fundingSources.length > 0 || isCompanyDirty(state)
    const buckets = aggregateSources(state.fundingSources)
    const dirty = isRunwayDirty(state)
    return generateCopySummary(
      state.company,
      buckets,
      hasFunding ? calculateFundingMix(state.company, buckets) : null,
      dirty ? calculateRunway(state.runway) : null,
      shareUrl(),
      state.currency,
      dirty ? state.runway : null,
    )
  }

  function trackShare(method: 'link' | 'email') {
    const buckets = aggregateSources(state.fundingSources)
    posthog?.capture('share_click', {
      method,
      active_tab: state.activeTab,
      source_count: state.fundingSources.length,
      has_safe_note: buckets.safe_note_estimate > 0,
      has_pending_award: state.runway.pendingAwardAmount > 0,
    })
  }

  async function copy(text: string, which: Exclude<Copied, null>): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setManualCopy(text)
      return false
    }
    setCopied(which)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setCopied(null), 1500)
    return true
  }

  async function handleShare() {
    if (await copy(shareUrl(), 'link')) trackShare('link')
  }

  function handleEmail() {
    const subject = encodeURIComponent('My funding summary')
    window.open(`mailto:?subject=${subject}&body=${encodeURIComponent(summaryText())}`, '_self')
    trackShare('email')
  }

  async function handleCopySummary() {
    if (!(await copy(summaryText(), 'summary'))) return
    const buckets = aggregateSources(state.fundingSources)
    posthog?.capture('copy_summary_click', {
      active_tab: state.activeTab,
      includes_runway: isRunwayDirty(state) && !calculateRunway(state.runway).error,
      has_safe_note: buckets.safe_note_estimate > 0,
      source_count: state.fundingSources.length,
    })
  }

  return { copied, manualCopy, clearManualCopy: () => setManualCopy(null), summaryText, handleShare, handleEmail, handleCopySummary }
}
