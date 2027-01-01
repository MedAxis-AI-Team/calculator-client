import { describe, it, expect } from 'vitest'
import { parseSharedState, parseAmount, parseMonths } from '../validators'
import { encodeState } from './legacyLink'
import { INITIAL_STATE } from '../reducer'
import type { AppState } from '../types'

const BASE_STATE: AppState = {
  ...INITIAL_STATE,
  fundingSources: [{ id: 'src-1', type: 'equity', amount: 1_000_000 }],
}

describe('encodeState + parseSharedState round-trip', () => {
  it('returns equal state after encode → decode', () => {
    const encoded = encodeState(BASE_STATE)
    const decoded = parseSharedState(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded?.currency).toBe(BASE_STATE.currency)
    expect(decoded?.activeTab).toBe(BASE_STATE.activeTab)
    expect(decoded?.company.preMoney).toBe(BASE_STATE.company.preMoney)
    expect(decoded?.fundingSources).toHaveLength(1)
    expect(decoded?.fundingSources[0].amount).toBe(1_000_000)
  })
})

describe('parseSharedState — invalid inputs', () => {
  it('returns null for invalid base64', () => {
    expect(parseSharedState('not-valid-base64!!!')).toBeNull()
  })

  it('returns null for wrong version', () => {
    const raw = btoa(JSON.stringify({ version: 2, ...INITIAL_STATE }))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null for invalid activeTab', () => {
    const raw = btoa(JSON.stringify({ version: 1, ...INITIAL_STATE, activeTab: 'unknown' }))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null for invalid currency', () => {
    const raw = btoa(JSON.stringify({ version: 1, ...INITIAL_STATE, currency: 'JPY' }))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null when company.preMoney is missing', () => {
    const state = { version: 1, ...INITIAL_STATE, company: { founderOwnershipPct: 75 } }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null when company.founderOwnershipPct is missing', () => {
    const state = { version: 1, ...INITIAL_STATE, company: { preMoney: 8_000_000 } }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null when fundingSources is not an array', () => {
    const state = { version: 1, ...INITIAL_STATE, fundingSources: 'not-an-array' }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null for invalid fundingSource type', () => {
    const state = {
      version: 1,
      ...INITIAL_STATE,
      fundingSources: [{ id: 'x', type: 'invalid_type', amount: 100 }],
    }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null for negative source amount', () => {
    const state = {
      version: 1,
      ...INITIAL_STATE,
      fundingSources: [{ id: 'x', type: 'equity', amount: -500 }],
    }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })

  it('returns null for invalid pendingTiming', () => {
    const state = {
      version: 1,
      ...INITIAL_STATE,
      runway: { ...INITIAL_STATE.runway, pendingTiming: 'NEVER' },
    }
    const raw = btoa(JSON.stringify(state))
    expect(parseSharedState(raw)).toBeNull()
  })
})

describe('parseSharedState — milestone fields', () => {
  const encodeRunway = (runway: Record<string, unknown>) =>
    btoa(JSON.stringify({ ...BASE_STATE, version: 1, runway: { ...INITIAL_STATE.runway, ...runway } }))

  it('legacy link without the new fields loads with both set to null', () => {
    const { cashOnHand, monthlyBurn, monthlyInflows, pendingAwardAmount, pendingTiming } = INITIAL_STATE.runway
    const legacyRunway = { cashOnHand, monthlyBurn, monthlyInflows, pendingAwardAmount, pendingTiming }
    const legacy = btoa(JSON.stringify({ version: 1, ...BASE_STATE, runway: legacyRunway }))
    const decoded = parseSharedState(legacy)
    expect(decoded?.runway.milestoneMonth).toBeNull()
    expect(decoded?.runway.exactReceiptMonth).toBeNull()
    expect(decoded?.runway.cashOnHand).toBe(INITIAL_STATE.runway.cashOnHand)
  })

  it('round-trips both values', () => {
    const decoded = parseSharedState(encodeState({ ...BASE_STATE, runway: { ...BASE_STATE.runway, milestoneMonth: 12, exactReceiptMonth: 11 } }))
    expect(decoded?.runway.milestoneMonth).toBe(12)
    expect(decoded?.runway.exactReceiptMonth).toBe(11)
  })

  it.each([0, 61, 4.5, -3, '12', true])('invalid value %s becomes null without discarding the model', bad => {
    const decoded = parseSharedState(encodeRunway({ milestoneMonth: bad, exactReceiptMonth: bad }))
    expect(decoded).not.toBeNull()
    expect(decoded?.runway.milestoneMonth).toBeNull()
    expect(decoded?.runway.exactReceiptMonth).toBeNull()
  })
})

describe('parseAmount', () => {
  it.each([
    ['1,200,000.50', 1_200_001], ['1.2M', 1_200_000], ['250K', 250_000], ['$400,000', 400_000],
    ['45,000.75', 45_001], ['CA$ 1.5m', 1_500_000], ['£500', 500], ['.5k', 500],
  ])('reads %s', (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected)
  })

  it.each(['', '1,2', '1.200,50', '12,00,000', '-5', '1e6', '1.2MM', 'abc', '$'])('rejects "%s"', raw => {
    expect(parseAmount(raw)).toBeNull()
  })
})

describe('parseMonths', () => {
  it('accepts whole numbers only', () => {
    expect(parseMonths(' 12 ')).toBe(12)
    for (const raw of ['8.5', '8.', '', '-1', '1e2']) expect(parseMonths(raw)).toBeNull()
  })
})
