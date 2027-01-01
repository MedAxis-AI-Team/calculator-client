import type { AppState, AppAction } from '../../lib/types'
import { useDebounced } from '../../hooks/useDebounced'
import Faq from '../../components/Faq'
import RunwayInputs from './RunwayInputs'
import RunwayResults from './RunwayResults'
import MilestoneSection from './MilestoneSection'
import { calculateRunway } from '../../lib/calculations'

const QUESTIONS = [
  {
    question: 'How is runway calculated?',
    answer: (
      <>
        <p>Runway = cash / (burn - inflows).</p>
        <p>Pending awards are modeled as cash received on your expected receipt month, or the midpoint of your selected window.</p>
      </>
    ),
  },
  {
    question: 'Is a pending award part of my runway?',
    answer: <p>Pending awards are shown as a secondary scenario. They are not included in your primary runway.</p>,
  },
  {
    question: 'How can I use this for my next milestone?',
    answer: <p>Use this to estimate whether your capital mix reaches your next regulatory, clinical, technical, or commercial milestone (e.g., Pre-IND / CTA, CE Mark or Health Canada submission, pilot readout, pivotal study, Phase 1/2 data).</p>,
  },
]

interface Props {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  onMilestoneOpen: () => void
}

export default function RunwayTab({ state, dispatch, onMilestoneOpen }: Props) {
  // Figures wait for a pause in typing so they count once to the final number
  const result = calculateRunway(useDebounced(state.runway))
  return (
    <div>
      <RunwayInputs runway={state.runway} currency={state.currency} dispatch={dispatch} />
      <RunwayResults result={result} currency={state.currency} />
      <MilestoneSection runway={state.runway} result={result} currency={state.currency} dispatch={dispatch} onOpen={onMilestoneOpen} />
      <Faq items={QUESTIONS} />
    </div>
  )
}
