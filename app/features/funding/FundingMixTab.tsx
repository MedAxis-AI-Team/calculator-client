import type { AppState, AppAction } from '../../lib/types'
import { useDebounced } from '../../hooks/useDebounced'
import Faq from '../../components/Faq'
import CompanyBasics from './CompanyBasics'
import FundingSourcesList from './FundingSourcesList'
import FundingResults from './FundingResults'
import { aggregateSources, calculateFundingMix } from '../../lib/calculations'

const QUESTIONS = [
  {
    question: 'How is founder ownership calculated?',
    answer: (
      <>
        <p>Primary ownership metric uses priced equity only.</p>
        <p>SAFE/note dilution is an estimate and excluded from the primary metric.</p>
      </>
    ),
  },
]

interface Props {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  onLoadExample: () => void
}

export default function FundingMixTab({ state, dispatch, onLoadExample }: Props) {
  const { company, fundingSources, currency } = state
  // Figures wait for a pause in typing so they count once to the final number
  const buckets = aggregateSources(useDebounced(fundingSources))
  const mix = calculateFundingMix(useDebounced(company), buckets)

  return (
    <div>
      <CompanyBasics company={company} currency={currency} dispatch={dispatch} />
      <FundingSourcesList
        fundingSources={fundingSources}
        currency={currency}
        dispatch={dispatch}
        onLoadExample={onLoadExample}
      />
      <FundingResults mix={mix} buckets={buckets} currency={currency} />
      <Faq items={QUESTIONS} />
    </div>
  )
}
