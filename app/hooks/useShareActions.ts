import { useState } from 'react'
import { usePostHog } from 'posthog-js/react'
import type { AppState } from '../lib/types'
import { aggregateSources, calculateFundingMix, calculateRunway, generateCopySummary } from '../lib/calculations'
import { encodeState } from '../lib/validators'
import { INITIAL_STATE } from '../lib/reducer'

function isRunwayDirty(state: AppState): boolean {
  return JSON.stringify(state.runway) !== JSON.stringify(INITIAL_STATE.runway)
}

type CopiedBtn = 'share' | 'summary' | null

interface UseShareActionsReturn {
  copiedBtn: CopiedBtn
  handleShare: () => Promise<void>
  handleEmail: () => void
  handleCopySummary: () => Promise<void>
}

export function useShareActions(state: AppState): UseShareActionsReturn {
  const [copiedBtn, setCopiedBtn] = useState<CopiedBtn>(null)
  const posthog = usePostHog()

  function shareUrl(): string {
    const url = new URL(window.location.href)
    url.searchParams.set('model', encodeState(state))
    return url.toString()
  }

  function summaryText(): string {
    const companyDirty = JSON.stringify(state.company) !== JSON.stringify(INITIAL_STATE.company)
    const hasFunding = state.fundingSources.length > 0 || companyDirty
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

  function showCopied(which: CopiedBtn) {
    setCopiedBtn(which)
    setTimeout(() => setCopiedBtn(null), 1500)
  }

  async function handleShare() {
    const url = shareUrl()
    try {
      await navigator.clipboard.writeText(url)
      trackShare('link')
      showCopied('share')
    } catch {
      window.prompt('Copy this URL to share:', url)
    }
  }

  function handleEmail() {
    const subject = encodeURIComponent('My funding mix model')
    window.open(`mailto:?subject=${subject}&body=${encodeURIComponent(summaryText())}`, '_self')
    trackShare('email')
  }

  async function handleCopySummary() {
    const text = summaryText()
    try {
      await navigator.clipboard.writeText(text)
      const buckets = aggregateSources(state.fundingSources)
      posthog?.capture('copy_summary_click', {
        active_tab: state.activeTab,
        includes_runway: isRunwayDirty(state) && !calculateRunway(state.runway).error,
        has_safe_note: buckets.safe_note_estimate > 0,
        source_count: state.fundingSources.length,
      })
      showCopied('summary')
    } catch {
      window.prompt('Copy this summary:', text)
    }
  }

  return { copiedBtn, handleShare, handleEmail, handleCopySummary }
}
