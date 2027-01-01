import { useState } from 'react'
import { Collapsible } from 'radix-ui'
import type { AppAction, Currency, RunwayResult, RunwayState } from '../../lib/types'
import MonthInput from '../../components/MonthInput'
import ResultCard from '../../components/ResultCard'
import { describeBalance, describeMilestone } from '../../lib/formatters'
import './MilestoneSection.css'

interface Props {
  runway: RunwayState
  result: RunwayResult
  currency: Currency
  dispatch: React.Dispatch<AppAction>
  onOpen: () => void
}

export default function MilestoneSection({ runway, result, currency, dispatch, onOpen }: Props) {
  const hasMilestone = runway.milestoneMonth !== null
  const [open, setOpen] = useState(hasMilestone)
  const [prevHasMilestone, setPrevHasMilestone] = useState(hasMilestone)

  // Shared links hydrate after first render, so open when a milestone arrives rather than only on mount
  if (hasMilestone !== prevHasMilestone) {
    setPrevHasMilestone(hasMilestone)
    if (hasMilestone) setOpen(true)
  }

  const milestone = result.error === null ? result.milestone : null
  const text = milestone && describeMilestone(milestone, currency)

  return (
    <Collapsible.Root className="milestone-section" open={open} onOpenChange={setOpen}>
      {/* onClick, not onOpenChange: programmatic opens (shared links) must not count as a founder opening it */}
      <Collapsible.Trigger className="milestone-section__summary" onClick={() => { if (!open) onOpen() }}>
        Will your cash reach your next milestone?
      </Collapsible.Trigger>
      <Collapsible.Content className="collapsible__content">
      <div className="milestone-section__body">
        <div className="milestone-section__input">
          <MonthInput
            label="Months to milestone"
            value={runway.milestoneMonth}
            onChange={v => dispatch({ type: 'SET_RUNWAY_FIELD', field: 'milestoneMonth', value: v })}
            hint="Months from today until your next regulatory, clinical, technical, or commercial milestone."
          />
        </div>
        {milestone && text && (
          <ResultCard label={`Cash at your milestone (month ${milestone.month})`} value={milestone.baselineBalance} format={n => describeBalance(Math.round(n), currency)} sub="Current cash only">
            {text.notes.map(note => <span key={note} className="result-card__sub">{note}</span>)}
          </ResultCard>
        )}
      </div>
      </Collapsible.Content>
    </Collapsible.Root>
  )
}
