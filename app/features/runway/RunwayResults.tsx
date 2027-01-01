import type { RunwayResult, AwardScenario, Currency } from '../../lib/types'
import ResultCard from '../../components/ResultCard'
import { formatMonths, formatCurrency, formatDate } from '../../lib/formatters'
import './RunwayResults.css'

interface Props {
  result: RunwayResult | null
  currency: Currency
}

export default function RunwayResults({ result, currency }: Props) {
  if (!result) return null

  if (result.error !== null) {
    const missing = result.error === 'NO_MONTHLY_BURN'
    return (
      <div className="runway-results">
        <ResultCard
          label="Runway status"
          value={missing ? 'Monthly burn needed' : 'Not limited'}
          sub={missing ? result.message : 'Monthly inflows meet or exceed burn, so runway is not constrained'}
        />
      </div>
    )
  }

  const money = (n: number) => formatCurrency(Math.round(n), currency)

  return (
    <section className="runway-results">
      <div className="runway-results__primary">
        <ResultCard
          label="Current runway"
          value={result.currentRunwayMonths}
          format={formatMonths}
        />
        {result.awardScenario && <AwardScenarioCard scenario={result.awardScenario} currency={currency} />}
        {result.cashOutDate && (
          <ResultCard
            label="Estimated cash-out"
            value={formatDate(result.cashOutDate)}
          />
        )}
        <ResultCard
          label="Capital needed: 18 months"
          value={result.capitalTo18Months}
          format={money}
          sub="Additional capital to reach 18-month milestone, excluding pending awards"
        />
        <ResultCard
          label="Capital needed: 24 months"
          value={result.capitalTo24Months}
          format={money}
          sub="Additional capital to reach 24-month milestone, excluding pending awards"
        />
      </div>
    </section>
  )
}

function AwardScenarioCard({ scenario, currency }: { scenario: AwardScenario; currency: Currency }) {
  if (scenario.type === 'AWARD_ON_SCHEDULE') {
    return (
      <ResultCard
        label="Runway with pending award (scenario)"
        value={scenario.totalRunwayWithAward}
        format={formatMonths}
        sub={scenario.isExact
          ? `If award arrives in month ${scenario.timingMidpoint}`
          : `If award arrives in ~${scenario.timingMidpoint} months`}
        accent="amber"
      />
    )
  }
  if (scenario.type === 'CASH_OUT_BEFORE_AWARD') {
    return (
      <ResultCard
        label="Warning: cash out before award arrives"
        value={scenario.bridgeNeeded}
        format={n => formatCurrency(Math.round(n), currency)}
        sub={`Bridge needed to reach award timing (${scenario.timingMidpoint} mo). If funded: ${formatMonths(scenario.bridgeFundedRunway)} total.`}
        accent="warning"
      />
    )
  }
  return (
    <ResultCard
      label="Pending award: timing uncertain"
      value={scenario.ifAwardedMonths}
      format={formatMonths}
      sub="Excluded from primary runway. Shown only if award arrives."
      accent="amber"
    />
  )
}
