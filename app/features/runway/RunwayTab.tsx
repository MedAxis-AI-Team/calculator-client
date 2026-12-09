import type { AppState, AppAction } from '../../lib/types'
import RunwayInputs from './RunwayInputs'
import RunwayResults from './RunwayResults'
import MilestoneSection from './MilestoneSection'
import { calculateRunway } from '../../lib/calculations'

interface Props {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  onMilestoneOpen: () => void
}

export default function RunwayTab({ state, dispatch, onMilestoneOpen }: Props) {
  const result = calculateRunway(state.runway)
  return (
    <div>
      <RunwayInputs runway={state.runway} currency={state.currency} dispatch={dispatch} />
      <RunwayResults result={result} currency={state.currency} />
      <MilestoneSection runway={state.runway} result={result} currency={state.currency} dispatch={dispatch} onOpen={onMilestoneOpen} />
    </div>
  )
}
