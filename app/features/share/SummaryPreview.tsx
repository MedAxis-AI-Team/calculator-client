import type { AppState } from '../../lib/types'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import ResultCard from '../../components/ResultCard'
import StackedBar from '../funding/StackedBar'
import { aggregateSources, calculateFundingMix, calculateRunway } from '../../lib/calculations'
import { formatCurrency, formatMonths, formatPct } from '../../lib/formatters'
import { isCompanyDirty, isRunwayDirty } from '../../lib/reducer'
import './SummaryPreview.css'

export type SummaryAction = 'email' | 'copy'

interface Props {
  /** Which action the founder picked; null keeps the preview closed */
  action: SummaryAction | null
  state: AppState
  text: string
  copied: boolean
  onClose: () => void
  onCopy: () => void
  onEmail: () => void
}

export default function SummaryPreview({ action, state, text, copied, onClose, onCopy, onEmail }: Props) {
  const buckets = aggregateSources(state.fundingSources)
  const mix = calculateFundingMix(state.company, buckets)
  const runway = calculateRunway(state.runway)
  const showOwnership = !mix.error && (buckets.totalCapitalRaised > 0 || isCompanyDirty(state))
  const showRunway = !runway.error && isRunwayDirty(state)

  return (
    <Modal
      open={action !== null}
      onClose={onClose}
      title="Your summary"
      description="The picture is a preview for you. The text below it is what gets sent."
      actions={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant={action === 'email' ? 'outline' : 'solid'} onClick={onCopy}>
            <span key={String(copied)} className="fade" aria-live="polite">{copied ? 'Summary copied' : 'Copy text'}</span>
          </Button>
          <Button variant={action === 'email' ? 'solid' : 'outline'} onClick={onEmail}>Open email draft</Button>
        </>
      }
    >
      <StackedBar buckets={buckets} currency={state.currency} />
      {(showOwnership || showRunway) && (
        <div className="summary-preview__cards">
          {showOwnership && !mix.error && (
            <ResultCard label="Founders own after the round" value={formatPct(mix.actualFounderOwnershipPct)} />
          )}
          {showRunway && !runway.error && (
            <>
              <ResultCard label="Cash lasts" value={formatMonths(runway.currentRunwayMonths)} />
              <ResultCard label="Needed for 18 months" value={formatCurrency(runway.capitalTo18Months, state.currency)} />
              <ResultCard label="Needed for 24 months" value={formatCurrency(runway.capitalTo24Months, state.currency)} />
            </>
          )}
        </div>
      )}
      <pre className="summary-preview__text" tabIndex={0}>
        {/* splitting on a captured group puts the URL at every odd index */}
        {text.split(/(https?:\/\/\S+)/).map((part, i) => i % 2
          ? <a key={i} href={part} target="_blank" rel="noreferrer">{part}</a>
          : part)}
      </pre>
    </Modal>
  )
}
