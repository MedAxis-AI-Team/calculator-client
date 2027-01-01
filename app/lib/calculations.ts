import type { FundingSource, Company, RunwayState, SourceBuckets, FundingMixResult, RunwayResult, AwardScenario, MilestoneResult, Currency } from './types'
import { formatCurrency, formatDate, describeMilestone } from './formatters'
import { toMonth } from './validators'

/**
 * Aggregates raw funding sources into categorised buckets.
 * `operating_cash` is excluded from `totalCapitalRaised` — it is existing revenue, not raised capital.
 */
export function aggregateSources(fundingSources: FundingSource[]): SourceBuckets {
  const buckets = {
    priced_equity: 0,
    safe_note_estimate: 0,
    grant_like: 0,
    operating_cash: 0,
    totalCapitalRaised: 0,
    totalModeledCash: 0,
    totalDilutive: 0,
    totalNonDilutive: 0,
  }

  for (const source of fundingSources) {
    const amt = Number(source.amount) || 0
    switch (source.type) {
      case 'equity':
        buckets.priced_equity += amt; break
      case 'safe':
      case 'convertible_note':
        buckets.safe_note_estimate += amt; break
      case 'public_grant':
      case 'rd_tax_credit':
      case 'foundation_award':
        buckets.grant_like += amt; break
      case 'operating_revenue':
        buckets.operating_cash += amt; break
    }
  }

  // operating_cash excluded from totalCapitalRaised
  buckets.totalCapitalRaised = buckets.priced_equity + buckets.safe_note_estimate + buckets.grant_like
  buckets.totalModeledCash   = buckets.totalCapitalRaised + buckets.operating_cash
  buckets.totalDilutive      = buckets.priced_equity + buckets.safe_note_estimate
  buckets.totalNonDilutive   = buckets.grant_like + buckets.operating_cash

  return buckets
}

/**
 * Calculates founder dilution and ownership metrics from priced equity only.
 * SAFE/note appears in `estimatedCombinedDilutionPct` (secondary) but never in the primary metric.
 * Returns `{ error: 'NO_PRE_MONEY' }` when `company.preMoney <= 0`.
 */
export function calculateFundingMix(company: Company, buckets: SourceBuckets): FundingMixResult {
  const { preMoney, founderOwnershipPct } = company
  const { priced_equity, safe_note_estimate, grant_like, totalCapitalRaised } = buckets

  if (preMoney <= 0) return { error: 'NO_PRE_MONEY' }

  const actualDilutionPct =
    priced_equity > 0 ? priced_equity / (preMoney + priced_equity) : 0

  const actualFounderOwnershipPct = founderOwnershipPct * (1 - actualDilutionPct)

  // All-equity comparison: priced_equity + grant_like (SAFE/note and operating excluded)
  const allEquityAmount = priced_equity + grant_like
  const allEquityDilutionPct =
    allEquityAmount > 0 ? allEquityAmount / (preMoney + allEquityAmount) : 0
  const allEquityFounderOwnershipPct = founderOwnershipPct * (1 - allEquityDilutionPct)

  const founderOwnershipPreservedPts = actualFounderOwnershipPct - allEquityFounderOwnershipPct
  const actualPostMoneyValuation = preMoney + priced_equity
  const illustrativeValuePreserved = (founderOwnershipPreservedPts / 100) * actualPostMoneyValuation

  const estimatedCombinedDilutionPct =
    priced_equity + safe_note_estimate > 0
      ? (priced_equity + safe_note_estimate) / (preMoney + priced_equity + safe_note_estimate)
      : 0

  const nonDilutiveSharePct =
    totalCapitalRaised > 0 ? (grant_like / totalCapitalRaised) * 100 : 0

  return {
    error: null,
    actualDilutionPct: actualDilutionPct * 100,
    actualFounderOwnershipPct,
    allEquityFounderOwnershipPct,
    founderOwnershipPreservedPts,
    actualPostMoneyValuation,
    illustrativeValuePreserved,
    estimatedCombinedDilutionPct: estimatedCombinedDilutionPct * 100,
    hasSafeNote: safe_note_estimate > 0,
    nonDilutiveSharePct,
  }
}

const TIMING_MIDPOINTS: Record<string, number | null> = {
  '1-3': 2, '3-6': 4.5, '6-12': 9, 'uncertain': null,
}

/**
 * Calculates runway and pending award scenarios.
 * The award scenario is always secondary — it never replaces `currentRunwayMonths`.
 * Returns `{ error: 'NET_BURN_NOT_POSITIVE' }` when `monthlyBurn <= monthlyInflows`.
 */
export function calculateRunway(runway: RunwayState): RunwayResult {
  const { cashOnHand, monthlyBurn, monthlyInflows, pendingAwardAmount, pendingTiming } = runway
  const netBurn = monthlyBurn - monthlyInflows

  if (netBurn <= 0) {
    return {
      error: 'NET_BURN_NOT_POSITIVE',
      message: 'Runway not limited at current net burn',
      netBurn,
      currentRunwayMonths: Infinity,
      cashOutDate: null,
      awardScenario: null,
      capitalTo18Months: null,
      capitalTo24Months: null,
      milestone: null,
    }
  }

  const currentRunwayMonths = cashOnHand / netBurn
  const cashOutDate = new Date()
  cashOutDate.setDate(cashOutDate.getDate() + Math.round(currentRunwayMonths * 30.4))

  const capitalTo18Months = Math.max(0, 18 * netBurn - cashOnHand)
  // Pending awards are deliberately excluded from both capital-needed figures (overrides context/001/calculations.js)
  const capitalTo24Months = Math.max(0, 24 * netBurn - cashOnHand)

  // An exact receipt month overrides the timing range, including 'uncertain'
  const exactReceiptMonth = toMonth(runway.exactReceiptMonth)
  const isExact = exactReceiptMonth !== null
  const receiptMonth = exactReceiptMonth ?? TIMING_MIDPOINTS[pendingTiming] ?? null
  let awardScenario: AwardScenario | null = null

  if (receiptMonth !== null && pendingAwardAmount > 0) {
    const cashAtAwardArrival = cashOnHand - receiptMonth * netBurn
    if (cashAtAwardArrival <= 0) {
      const bridgeNeeded = Math.max(0, receiptMonth * netBurn - cashOnHand)
      awardScenario = {
        type: 'CASH_OUT_BEFORE_AWARD',
        message: 'Cash out before pending award arrives. Primary runway excludes this grant.',
        bridgeNeeded,
        bridgeFundedRunway: receiptMonth + pendingAwardAmount / netBurn,
        timingMidpoint: receiptMonth,
        isExact,
      }
    } else {
      const remainingAfterAward = (cashAtAwardArrival + pendingAwardAmount) / netBurn
      awardScenario = {
        type: 'AWARD_ON_SCHEDULE',
        totalRunwayWithAward: receiptMonth + remainingAfterAward,
        timingMidpoint: receiptMonth,
        isExact,
      }
    }
  } else if (receiptMonth === null && pendingAwardAmount > 0) {
    awardScenario = {
      type: 'TIMING_UNCERTAIN',
      message: 'Pending award excluded from projection (timing uncertain)',
      ifAwardedMonths: currentRunwayMonths + pendingAwardAmount / netBurn,
    }
  }

  return {
    error: null,
    netBurn,
    currentRunwayMonths,
    cashOutDate,
    awardScenario,
    capitalTo18Months,
    capitalTo24Months,
    milestone: calculateMilestone(runway, netBurn, receiptMonth),
  }
}

/**
 * Cash balance at the founder's milestone month, with and without the pending award.
 * The bridge covers any shortfall before receipt and is treated as cash with no repayment.
 */
function calculateMilestone(runway: RunwayState, netBurn: number, receiptMonth: number | null): MilestoneResult | null {
  const month = toMonth(runway.milestoneMonth)
  if (month === null) return null

  const { cashOnHand, pendingAwardAmount } = runway
  const baselineBalance = cashOnHand - month * netBurn
  const base = { month, baselineBalance }

  if (pendingAwardAmount <= 0) return { ...base, award: { status: 'none' } }
  if (receiptMonth === null) return { ...base, award: { status: 'uncertain' } }
  if (receiptMonth > month) return { ...base, award: { status: 'after_milestone', receiptMonth } }

  const cashAtReceipt = cashOnHand - receiptMonth * netBurn
  const bridge = Math.max(0, -cashAtReceipt)
  return {
    ...base,
    award: {
      status: 'included',
      receiptMonth,
      awardAmount: pendingAwardAmount,
      cashAtReceipt,
      bridge,
      withAwardBalance: baselineBalance + bridge + pendingAwardAmount,
    },
  }
}

/**
 * Builds the short plain-text summary used by Copy summary and Email.
 * Pass `fundingMix` as null to leave out company values the founder never touched,
 * and `runwayResult` / `runwayState` as null to leave out an untouched runway.
 */
export function generateCopySummary(
  company: Company,
  buckets: SourceBuckets,
  fundingMix: FundingMixResult | null,
  runwayResult: RunwayResult | null,
  url: string,
  currency: Currency = 'USD',
  runwayState: RunwayState | null = null,
): string {
  const fmt = (v: number) => formatCurrency(v, currency)
  const pct = (v: number) => `${v.toFixed(1)}%`
  const months = (v: number) => `${v.toFixed(1)} months`
  const lines: string[] = ['MedAxis AI Funding Mix Summary']

  const funding: string[] = []
  if (buckets.totalCapitalRaised > 0) {
    const split = [
      buckets.totalDilutive > 0 ? `dilutive ${fmt(buckets.totalDilutive)}` : '',
      buckets.grant_like > 0 ? `non-dilutive ${fmt(buckets.grant_like)}` : '',
    ].filter(Boolean).join(', ')
    funding.push(`Raised: ${fmt(buckets.totalCapitalRaised)} (${split})`)
  }
  if (buckets.operating_cash > 0) funding.push(`Operating revenue: ${fmt(buckets.operating_cash)}`)
  if (fundingMix && !fundingMix.error) {
    funding.push(`Founder ownership: ${pct(company.founderOwnershipPct)} before, ${pct(fundingMix.actualFounderOwnershipPct)} after (${fmt(company.preMoney)} pre-money)`)
    if (fundingMix.founderOwnershipPreservedPts > 0) {
      funding.push(`Ownership preserved vs. all equity: +${fundingMix.founderOwnershipPreservedPts.toFixed(1)} pts`)
    }
    if (fundingMix.hasSafeNote) {
      funding.push(`Estimated dilution if SAFE/note converts: ~${pct(fundingMix.estimatedCombinedDilutionPct)}`)
    }
  }
  if (funding.length > 0) lines.push('', 'Funding', ...funding)

  if (runwayState && runwayResult) {
    const netBurn = runwayState.monthlyBurn - runwayState.monthlyInflows
    lines.push('', 'Runway', `Cash ${fmt(runwayState.cashOnHand)}, monthly burn ${fmt(runwayState.monthlyBurn)}${runwayState.monthlyInflows > 0 ? `, net burn ${fmt(netBurn)}` : ''}`)

    if (runwayResult.error === 'NET_BURN_NOT_POSITIVE') {
      lines.push(runwayResult.message)
    } else {
      const cashOut = runwayResult.cashOutDate ? ` (cash out ${formatDate(runwayResult.cashOutDate)})` : ''
      lines.push(`Runway: ${months(runwayResult.currentRunwayMonths)}${cashOut}`)
      lines.push(`Capital needed: ${fmt(runwayResult.capitalTo18Months)} for 18 months, ${fmt(runwayResult.capitalTo24Months)} for 24 months`)

      const award = fmt(runwayState.pendingAwardAmount)
      const scenario = runwayResult.awardScenario
      if (scenario?.type === 'AWARD_ON_SCHEDULE') {
        const when = scenario.isExact ? `in month ${scenario.timingMidpoint}` : `in ~${scenario.timingMidpoint} months`
        lines.push(`With ${award} award ${when}: ${months(scenario.totalRunwayWithAward)}`)
      } else if (scenario?.type === 'CASH_OUT_BEFORE_AWARD') {
        lines.push(`Cash runs out before the ${award} award. Bridge needed: ${fmt(scenario.bridgeNeeded)} (if secured: ${months(scenario.bridgeFundedRunway)})`)
      } else if (scenario?.type === 'TIMING_UNCERTAIN') {
        lines.push(`Pending ${award} award excluded (timing uncertain). If funded: ${months(scenario.ifAwardedMonths)}`)
      }

      if (runwayResult.milestone) {
        const m = describeMilestone(runwayResult.milestone, currency)
        lines.push(`Month ${runwayResult.milestone.month} milestone (current cash only): ${m.baseline}`, ...m.notes)
      }
    }
  }

  lines.push('', `Open this model: ${url}`, 'Planning estimate only, not legal or financial advice.')
  return lines.join('\n')
}
