'use client'

import { useReducer, useState } from 'react'
import Image from 'next/image'
import { useFeatureFlagVariantKey } from 'posthog-js/react'

import type { Currency } from './lib/types'
import Tabs from './components/Tabs'
import CurrencySelector from './components/CurrencySelector'
import ShareMenu from './components/ShareMenu'
import FundingMixTab from './features/funding/FundingMixTab'
import RunwayTab from './features/runway/RunwayTab'
import FooterCTA from './layouts/FooterCTA'

import { useUrlHydration, useShareActions, usePostHogTracking } from './hooks'
import Button from './components/Button'
import Modal from './components/Modal'
import SummaryPreview, { type SummaryAction } from './features/share/SummaryPreview'
import { reducer, INITIAL_STATE, isCompanyDirty, isRunwayDirty } from './lib/reducer'
import './components/animations.css'

export default function CalculatorPage() {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE)

  useUrlHydration(dispatch)

  const share = useShareActions(state)
  const { trackedDispatch, handleTabSwitch, trackLoadExample, trackMilestoneOpen, resultsRef } = usePostHogTracking(state, dispatch)
  const [summaryAction, setSummaryAction] = useState<SummaryAction | null>(null)
  const [confirmExample, setConfirmExample] = useState(false)

  const heroVariant = useFeatureFlagVariantKey('hero-subhead-test')
  const heroSub = heroVariant === 'diversification'
    ? 'Model your non-dilutive funding mix. See exactly how grants and tax credits reduce your equity ask and extend your runway.'
    : 'A free calculator built for life sciences founders combining grants, tax credits, and equity.'

  function loadExample() {
    setConfirmExample(false)
    dispatch({ type: 'LOAD_EXAMPLE' })
  }

  function handleLoadExampleClick() {
    trackLoadExample()
    if (state.fundingSources.length > 0 || isCompanyDirty(state) || isRunwayDirty(state)) setConfirmExample(true)
    else loadExample()
  }

  return (
    <>
      <header className="site-header">
        <a href="https://medaxisai.org" className="site-header__logo-link" aria-label="MedAxis AI">
          <Image src="/md.png" alt="MedAxis AI" width={32} height={32} className="site-header__logo" />
        </a>
        <CurrencySelector
          currency={state.currency}
          onChange={(c: Currency) => trackedDispatch({ type: 'SET_CURRENCY', currency: c })}
        />
      </header>

      <main className="page-wrap">
        <div className="hero">
          <h1 className="hero__title">Life Sciences Funding Mix Calculator</h1>
          <p className="hero__sub">{heroSub}</p>
          <p className="hero__disclaimer">
            For strategic planning only — not legal or financial advice. Supports US, Canadian, UK, and European non-equity funding contexts.
          </p>
        </div>

        <Tabs
          activeTab={state.activeTab}
          onSwitch={handleTabSwitch}
          panelsRef={resultsRef}
          actions={
            <ShareMenu
              copied={share.copied === 'link'}
              onCopyLink={share.handleShare}
              onEmailSummary={() => setSummaryAction('email')}
              onCopySummary={() => setSummaryAction('copy')}
            />
          }
          panels={{
            funding_mix: <FundingMixTab state={state} dispatch={trackedDispatch} onLoadExample={handleLoadExampleClick} />,
            runway: <RunwayTab state={state} dispatch={trackedDispatch} onMilestoneOpen={trackMilestoneOpen} />,
          }}
        />

        <FooterCTA />
      </main>

      <SummaryPreview
        action={summaryAction}
        state={state}
        text={summaryAction ? share.summaryText() : ''}
        copied={share.copied === 'summary'}
        onClose={() => setSummaryAction(null)}
        onCopy={share.handleCopySummary}
        onEmail={share.handleEmail}
      />

      <Modal
        open={confirmExample}
        onClose={() => setConfirmExample(false)}
        title="Replace your numbers?"
        description="Loading the example overwrites what you have entered. This cannot be undone."
        actions={
          <>
            <Button onClick={() => setConfirmExample(false)}>Keep my numbers</Button>
            <Button variant="solid" onClick={loadExample}>Load example</Button>
          </>
        }
      />

      <Modal
        open={share.manualCopy !== null}
        onClose={share.clearManualCopy}
        title="Copy this yourself"
        description="Your browser blocked automatic copying. Select the text below and copy it."
        actions={<Button onClick={share.clearManualCopy}>Close</Button>}
      >
        <p className="manual-copy">{share.manualCopy}</p>
      </Modal>
    </>
  )
}
