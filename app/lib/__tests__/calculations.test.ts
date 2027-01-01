import { describe, it, expect } from 'vitest'
import { aggregateSources, calculateFundingMix, calculateRunway, generateCopySummary } from '../calculations'
import type { FundingSource, Company, RunwayState } from '../types'

function src(type: FundingSource['type'], amount: number): FundingSource {
  return { id: type, type, amount }
}

function company(preMoney: number, founderOwnershipPct: number): Company {
  return { preMoney, founderOwnershipPct }
}

function runway(
  cashOnHand: number,
  monthlyBurn: number,
  monthlyInflows = 0,
  pendingAwardAmount = 0,
  pendingTiming: RunwayState['pendingTiming'] = 'uncertain',
  milestoneMonth: number | null = null,
  exactReceiptMonth: number | null = null,
): RunwayState {
  return { cashOnHand, monthlyBurn, monthlyInflows, pendingAwardAmount, pendingTiming, milestoneMonth, exactReceiptMonth }
}

describe('Scenario A: priced equity only', () => {
  it('dilution 20.0%, ownership 80.0%', () => {
    const buckets = aggregateSources([src('equity', 2_000_000)])
    const mix = calculateFundingMix(company(8_000_000, 100), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.actualDilutionPct).toBeCloseTo(20.0, 1)
    expect(mix.actualFounderOwnershipPct).toBeCloseTo(80.0, 1)
  })
})

describe('Scenario B: equity + grants', () => {
  it('dilution 13.04%, ownership 65.2%, preserved ~2.5pts, illustrative ~$230K', () => {
    const sources = [
      src('equity', 1_200_000),
      src('public_grant', 275_000),
      src('rd_tax_credit', 100_000),
    ]
    const buckets = aggregateSources(sources)
    const mix = calculateFundingMix(company(8_000_000, 75), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.actualDilutionPct).toBeCloseTo(13.04, 1)
    expect(mix.actualFounderOwnershipPct).toBeCloseTo(65.2, 1)
    expect(mix.founderOwnershipPreservedPts).toBeCloseTo(2.5, 0)
    expect(mix.illustrativeValuePreserved).toBeCloseTo(230_000, -4)
  })
})

describe('Scenario C: basic runway', () => {
  it('runway ~8.9 months', () => {
    const result = calculateRunway(runway(400_000, 45_000))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.currentRunwayMonths).toBeCloseTo(8.9, 1)
  })
})

describe('Scenario D: award on schedule (3-6 mo timing)', () => {
  it('total runway ~15.0 months', () => {
    const result = calculateRunway(runway(400_000, 45_000, 0, 275_000, '3-6'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario?.type).toBe('AWARD_ON_SCHEDULE')
    if (result.awardScenario?.type !== 'AWARD_ON_SCHEDULE') return
    expect(result.awardScenario.totalRunwayWithAward).toBeCloseTo(15.0, 1)
  })
})

describe('Scenario E: cash out before award (6-12 mo timing)', () => {
  it('returns CASH_OUT_BEFORE_AWARD with bridge amount', () => {
    const result = calculateRunway(runway(150_000, 45_000, 0, 275_000, '6-12'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario?.type).toBe('CASH_OUT_BEFORE_AWARD')
    if (result.awardScenario?.type !== 'CASH_OUT_BEFORE_AWARD') return
    expect(result.awardScenario.bridgeNeeded).toBeCloseTo(255_000, -3)
  })
})

describe('Scenario F: net burn not positive', () => {
  it('asks for monthly burn when it is blank, with or without inflows', () => {
    expect(calculateRunway(runway(400_000, 0)).error).toBe('NO_MONTHLY_BURN')
    expect(calculateRunway(runway(400_000, 0, 10_000)).error).toBe('NO_MONTHLY_BURN')
  })

  it('returns NET_BURN_NOT_POSITIVE when burn equals inflows', () => {
    const result = calculateRunway(runway(400_000, 45_000, 45_000))
    expect(result.error).toBe('NET_BURN_NOT_POSITIVE')
  })

  it('returns NET_BURN_NOT_POSITIVE when inflows exceed burn', () => {
    const result = calculateRunway(runway(400_000, 30_000, 50_000))
    expect(result.error).toBe('NET_BURN_NOT_POSITIVE')
  })
})

describe('Scenario G: no pre-money valuation', () => {
  it('returns NO_PRE_MONEY when preMoney is 0', () => {
    const buckets = aggregateSources([src('equity', 2_000_000)])
    const mix = calculateFundingMix(company(0, 75), buckets)
    expect(mix.error).toBe('NO_PRE_MONEY')
  })
})

describe('aggregateSources', () => {
  it('excludes operating_cash from totalCapitalRaised', () => {
    const buckets = aggregateSources([
      src('equity', 1_000_000),
      src('operating_revenue', 500_000),
    ])
    expect(buckets.totalCapitalRaised).toBe(1_000_000)
    expect(buckets.operating_cash).toBe(500_000)
  })

  it('groups safe and convertible_note into safe_note_estimate', () => {
    const buckets = aggregateSources([
      src('safe', 300_000),
      src('convertible_note', 200_000),
    ])
    expect(buckets.safe_note_estimate).toBe(500_000)
  })

  it('groups grant types into grant_like', () => {
    const buckets = aggregateSources([
      src('public_grant', 100_000),
      src('rd_tax_credit', 50_000),
      src('foundation_award', 25_000),
    ])
    expect(buckets.grant_like).toBe(175_000)
  })
})

describe('Edge: grants-only (no priced equity)', () => {
  it('dilution is 0, but preserved pts are positive vs all-equity alternative', () => {
    const buckets = aggregateSources([src('public_grant', 500_000)])
    const mix = calculateFundingMix(company(5_000_000, 80), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.actualDilutionPct).toBe(0)
    expect(mix.actualFounderOwnershipPct).toBe(80)
    expect(mix.founderOwnershipPreservedPts).toBeCloseTo(7.27, 1)
  })

  it('nonDilutiveSharePct is 100% when only grant sources', () => {
    const buckets = aggregateSources([src('public_grant', 300_000), src('foundation_award', 200_000)])
    const mix = calculateFundingMix(company(5_000_000, 80), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.nonDilutiveSharePct).toBe(100)
  })
})

describe('Edge: SAFE + equity combined dilution', () => {
  it('estimatedCombinedDilutionPct > actualDilutionPct when SAFE is present', () => {
    const buckets = aggregateSources([src('equity', 1_000_000), src('safe', 500_000)])
    const mix = calculateFundingMix(company(8_000_000, 75), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.hasSafeNote).toBe(true)
    expect(mix.estimatedCombinedDilutionPct).toBeCloseTo(15.79, 1)
    expect(mix.estimatedCombinedDilutionPct).toBeGreaterThan(mix.actualDilutionPct)
  })

  it('hasSafeNote is false with no SAFE/convertible sources', () => {
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(company(8_000_000, 75), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    expect(mix.hasSafeNote).toBe(false)
  })
})

describe('Edge: runway boundary conditions', () => {
  it('cashOnHand=0 gives 0 months runway', () => {
    const result = calculateRunway(runway(0, 45_000))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.currentRunwayMonths).toBe(0)
    expect(result.capitalTo18Months).toBe(18 * 45_000)
  })

  it('exactly 18-month runway gives capitalTo18Months=0', () => {
    const result = calculateRunway(runway(18 * 45_000, 45_000))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.currentRunwayMonths).toBeCloseTo(18, 5)
    expect(result.capitalTo18Months).toBe(0)
  })

  it('pendingAwardAmount=0 with explicit timing produces no award scenario', () => {
    const result = calculateRunway(runway(400_000, 45_000, 0, 0, '3-6'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario).toBeNull()
  })

  it('CASH_OUT_BEFORE_AWARD message includes primary runway note', () => {
    const result = calculateRunway(runway(150_000, 45_000, 0, 275_000, '6-12'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario?.type).toBe('CASH_OUT_BEFORE_AWARD')
    if (result.awardScenario?.type !== 'CASH_OUT_BEFORE_AWARD') return
    expect(result.awardScenario.message).toContain('Primary runway excludes this grant')
  })

  it('bridgeFundedRunway for CASH_OUT_BEFORE_AWARD matches reference (15.11 months)', () => {
    const result = calculateRunway(runway(150_000, 45_000, 0, 275_000, '6-12'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    if (result.awardScenario?.type !== 'CASH_OUT_BEFORE_AWARD') return
    expect(result.awardScenario.bridgeFundedRunway).toBeCloseTo(15.11, 1)
  })

  it('capitalTo24Months ignores an on-schedule award', () => {
    const result = calculateRunway(runway(400_000, 45_000, 0, 275_000, '3-6'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario?.type).toBe('AWARD_ON_SCHEDULE')
    expect(result.capitalTo18Months).toBe(410_000)
    expect(result.capitalTo24Months).toBe(680_000)
  })

  it('TIMING_UNCERTAIN scenario when pendingTiming is uncertain', () => {
    const result = calculateRunway(runway(400_000, 45_000, 0, 275_000, 'uncertain'))
    expect(result.error).toBeNull()
    if (result.error !== null) return
    expect(result.awardScenario?.type).toBe('TIMING_UNCERTAIN')
    if (result.awardScenario?.type !== 'TIMING_UNCERTAIN') return
    expect(result.awardScenario.ifAwardedMonths).toBeCloseTo(15.0, 1)
  })
})

describe('Edge: illustrativeValuePreserved precision', () => {
  it('matches reference output for scenario B within $1', () => {
    const sources = [
      src('equity', 1_200_000),
      src('public_grant', 275_000),
      src('rd_tax_credit', 100_000),
    ]
    const buckets = aggregateSources(sources)
    const mix = calculateFundingMix(company(8_000_000, 75), buckets)
    expect(mix.error).toBeNull()
    if (mix.error !== null) return
    // Raw float: 234986.945..., which rounds to $235K in UI, within spec "≈$230K" estimate
    expect(mix.illustrativeValuePreserved).toBeCloseTo(234_987, 0)
  })
})

describe('generateCopySummary', () => {
  const co: Company = { preMoney: 8_000_000, founderOwnershipPct: 75 }
  const url = 'https://calculator.medaxisai.org'

  it('returns a partial summary even when fundingMix has an error', () => {
    const buckets = aggregateSources([])
    const result = generateCopySummary(co, buckets, { error: 'NO_PRE_MONEY' }, null, url)
    expect(result).toContain('MedAxis AI')
    expect(result).toContain(url)
    expect(result).not.toContain('Founders own')
  })

  it('omits the runway section when runwayResult and runwayState are both null', () => {
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, null, url)
    expect(result).not.toContain('RUNWAY')
    expect(result).toContain(url)
  })

  it('leaves out company values when fundingMix is null', () => {
    const rs = runway(400_000, 45_000)
    const result = generateCopySummary(co, aggregateSources([]), null, calculateRunway(rs), url, 'USD', rs)
    expect(result).not.toContain('pre-money')
    expect(result).not.toContain('\nFUNDING\n')
    expect(result).toContain('The cash lasts 8.9 months')
  })

  it('is plain text with no markdown syntax', () => {
    const rs = runway(400_000, 45_000, 0, 275_000, '3-6')
    const buckets = aggregateSources([src('equity', 1_000_000), src('safe', 500_000)])
    const result = generateCopySummary(co, buckets, calculateFundingMix(co, buckets), calculateRunway(rs), url, 'USD', rs)
    expect(result.replace(url, '')).not.toMatch(/[|#*<>~+=\[\]\u2014]/)
  })

  it('includes SAFE/note row and disclaimer when safe_note_estimate > 0', () => {
    const buckets = aggregateSources([src('equity', 1_000_000), src('safe', 500_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, null, url)
    expect(result).toContain('SAFE or note converts')
  })

  it('formats amounts under $1K using toLocaleString', () => {
    const buckets = aggregateSources([src('equity', 500)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, null, url)
    expect(result).toContain('$500')
  })

  it('includes AWARD_ON_SCHEDULE line with timing and total runway', () => {
    const rs = runway(400_000, 45_000, 0, 275_000, '3-6')
    const runwayResult = calculateRunway(rs)
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, runwayResult, url, 'USD', rs)
    expect(result).toContain('If the $275K award arrives in about 4.5 months')
  })

  it('includes CASH_OUT_BEFORE_AWARD warning with bridge amount and funded runway', () => {
    const rs = runway(150_000, 45_000, 0, 275_000, '6-12')
    const runwayResult = calculateRunway(rs)
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, runwayResult, url, 'USD', rs)
    expect(result).toContain('The cash runs out before the $275K award arrives')
    expect(result).toContain('A bridge of')
    expect(result).toContain('with it the cash lasts')
  })

  it('includes TIMING_UNCERTAIN note with ifAwardedMonths', () => {
    const rs = runway(400_000, 45_000, 0, 275_000, 'uncertain')
    const runwayResult = calculateRunway(rs)
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, runwayResult, url, 'USD', rs)
    expect(result).toContain('timing is uncertain')
    expect(result).toContain('15.0 months')
  })

  it('includes an operating revenue line when operating_cash > 0', () => {
    const buckets = aggregateSources([src('equity', 1_000_000), src('operating_revenue', 200_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, null, url)
    expect(result).toContain('Operating revenue: $200K')
  })

  it('includes net burn when inflows > 0', () => {
    const rs = runway(400_000, 45_000, 10_000)
    const runwayResult = calculateRunway(rs)
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, runwayResult, url, 'USD', rs)
    expect(result).toContain('the monthly burn is $35K')
  })

  it('includes NET_BURN_NOT_POSITIVE message in runway section', () => {
    const rs = runway(400_000, 30_000, 30_000)
    const runwayResult = calculateRunway(rs)
    const buckets = aggregateSources([src('equity', 1_000_000)])
    const mix = calculateFundingMix(co, buckets)
    const result = generateCopySummary(co, buckets, mix, runwayResult, url, 'USD', rs)
    expect(result).toContain('Runway not limited')
  })
})

describe('Milestone projection (Asana QA fixture: $400K cash, $45K burn, $275K award, month-12 milestone)', () => {
  const fixture = (exact: number | null, timing: RunwayState['pendingTiming'] = 'uncertain', milestone: number | null = 12, cash = 400_000) =>
    calculateRunway(runway(cash, 45_000, 0, 275_000, timing, milestone, exact))

  function milestoneOf(result: ReturnType<typeof calculateRunway>) {
    if (result.error !== null || !result.milestone) throw new Error('expected a milestone result')
    return result.milestone
  }

  function included(result: ReturnType<typeof calculateRunway>) {
    const m = milestoneOf(result)
    if (m.award.status !== 'included') throw new Error(`expected award included, got ${m.award.status}`)
    return m.award
  }

  it('baseline gap is $140K', () => {
    expect(milestoneOf(fixture(8)).baselineBalance).toBe(-140_000)
  })

  it('receipt month 8: no bridge, $135K remaining', () => {
    const a = included(fixture(8))
    expect(a.bridge).toBe(0)
    expect(a.withAwardBalance).toBe(135_000)
  })

  it('receipt month 11: $95K bridge, $230K remaining', () => {
    const a = included(fixture(11))
    expect(a.bridge).toBe(95_000)
    expect(a.withAwardBalance).toBe(230_000)
  })

  it('receipt month 12 (same as milestone): $140K bridge, $275K remaining', () => {
    const a = included(fixture(12))
    expect(a.bridge).toBe(140_000)
    expect(a.withAwardBalance).toBe(275_000)
  })

  it('receipt month 13: award excluded, $140K gap, separate $185K runway bridge warning', () => {
    const result = fixture(13)
    const m = milestoneOf(result)
    expect(m.award).toEqual({ status: 'after_milestone', receiptMonth: 13 })
    expect(m.baselineBalance).toBe(-140_000)
    if (result.error !== null || result.awardScenario?.type !== 'CASH_OUT_BEFORE_AWARD') throw new Error('expected bridge warning')
    expect(result.awardScenario.bridgeNeeded).toBe(185_000)
  })

  it('3-6 range, milestone 4: $220K remaining, award excluded (midpoint 4.5 not rounded)', () => {
    const m = milestoneOf(fixture(null, '3-6', 4))
    expect(m.baselineBalance).toBe(220_000)
    expect(m.award).toEqual({ status: 'after_milestone', receiptMonth: 4.5 })
  })

  it('3-6 range, milestone 5: $175K baseline, $450K with award', () => {
    const result = fixture(null, '3-6', 5)
    expect(milestoneOf(result).baselineBalance).toBe(175_000)
    expect(included(result).withAwardBalance).toBe(450_000)
  })

  it('6-12 range: exact month 8 overrides it; clearing restores month 9 ($5K bridge, $140K remaining)', () => {
    expect(included(fixture(8, '6-12')).receiptMonth).toBe(8)
    const restored = included(fixture(null, '6-12'))
    expect(restored.receiptMonth).toBe(9)
    expect(restored.bridge).toBe(5_000)
    expect(restored.withAwardBalance).toBe(140_000)
  })

  it('$360K cash, receipt month 8: cash exactly $0 at receipt, $95K remaining with award', () => {
    const a = included(fixture(8, 'uncertain', 12, 360_000))
    expect(a.cashAtReceipt).toBe(0)
    expect(a.bridge).toBe(0)
    expect(a.withAwardBalance).toBe(95_000)
  })

  it('$0 at receipt keeps the existing runway warning with a $0 bridge', () => {
    const result = fixture(8, 'uncertain', 12, 360_000)
    if (result.error !== null || result.awardScenario?.type !== 'CASH_OUT_BEFORE_AWARD') throw new Error('expected bridge warning')
    expect(result.awardScenario.bridgeNeeded).toBe(0)
  })

  it('receipt 11, milestone 20: $95K bridge, $130K still needed after bridge and award', () => {
    const a = included(fixture(11, 'uncertain', 20))
    expect(a.bridge).toBe(95_000)
    expect(a.withAwardBalance).toBe(-130_000)
  })

  it('receipt after month 24: 24-month card shows $680K baseline need', () => {
    const result = fixture(30)
    if (result.error !== null) throw new Error('expected result')
    expect(result.capitalTo24Months).toBe(680_000)
  })

  it.each([8, 9])('award in month %i leaves both capital figures at their baseline', month => {
    const result = fixture(month)
    if (result.error !== null) throw new Error('expected result')
    expect([result.capitalTo18Months, result.capitalTo24Months]).toEqual([410_000, 680_000])
  })

  it('exact month overrides uncertain timing for the award scenario', () => {
    const result = fixture(8)
    if (result.error !== null) throw new Error('expected result')
    expect(result.awardScenario).toMatchObject({ type: 'AWARD_ON_SCHEDULE', timingMidpoint: 8, isExact: true })
  })

  it('uncertain timing without exact month: baseline only, award excluded', () => {
    expect(milestoneOf(fixture(null)).award).toEqual({ status: 'uncertain' })
  })

  it('zero award: baseline only', () => {
    const m = milestoneOf(calculateRunway(runway(400_000, 45_000, 0, 0, '3-6', 12, 8)))
    expect(m.award).toEqual({ status: 'none' })
  })

  it('net burn <= 0: no milestone result', () => {
    const result = calculateRunway(runway(400_000, 45_000, 45_000, 275_000, '3-6', 12, 8))
    expect(result.milestone).toBeNull()
  })

  it('cleared milestone: no milestone result, exact receipt month still applies', () => {
    const result = fixture(8, '6-12', null)
    if (result.error !== null) throw new Error('expected result')
    expect(result.milestone).toBeNull()
    expect(result.awardScenario).toMatchObject({ timingMidpoint: 8, isExact: true })
  })
})

describe('generateCopySummary: milestone', () => {
  const buckets = aggregateSources([])
  const mix = calculateFundingMix(company(8_000_000, 75), buckets)
  const summarize = (state: RunwayState) => generateCopySummary(company(8_000_000, 75), buckets, mix, calculateRunway(state), 'https://x', 'USD', state)

  it('mirrors bridge wording and conditional label', () => {
    const text = summarize(runway(400_000, 45_000, 0, 275_000, 'uncertain', 12, 11))
    expect(text).toContain('MILESTONE (month 12)')
    expect(text).toContain('$140K still needed')
    expect(text).toContain('With a $95K bridge and the $275K award in month 11: $230K remaining.')
    expect(text).toContain('Conditional on raising the bridge and receiving the award as modeled.')
  })

  it('shows "Cash reaches $0 at receipt" at the zero boundary', () => {
    const text = summarize(runway(360_000, 45_000, 0, 275_000, 'uncertain', 12, 8))
    expect(text).toContain('Cash reaches $0 at receipt (month 8).')
  })

  it('explains the exclusion when receipt is after the milestone', () => {
    expect(summarize(runway(400_000, 45_000, 0, 275_000, 'uncertain', 12, 13))).toContain('after your milestone')
  })

  it('omits the milestone section when no milestone is set', () => {
    expect(summarize(runway(400_000, 45_000, 0, 275_000, 'uncertain', null, 8))).not.toContain('MILESTONE')
  })
})
