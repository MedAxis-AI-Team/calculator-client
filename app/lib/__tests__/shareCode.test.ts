import { describe, it, expect } from 'vitest'
import { encodeShareCode, parseShareCode } from '../shareCode'
import { INITIAL_STATE, reducer } from '../reducer'
import type { AppState } from '../types'

const withoutIds = (s: AppState) => ({ ...s, fundingSources: s.fundingSources.map(({ type, amount }) => ({ type, amount })) })

describe('short share links', () => {
  it('writes only what differs from the defaults', () => {
    expect(encodeShareCode(INITIAL_STATE)).toBe('tf')
    const state = { ...INITIAL_STATE, activeTab: 'runway' as const, runway: { ...INITIAL_STATE.runway, milestoneMonth: 12, exactReceiptMonth: 11 } }
    expect(encodeShareCode(state)).toBe('tr-ms12-rc11')
  })

  it('round-trips every field, using only letters, digits, dots and hyphens', () => {
    const state: AppState = {
      ...reducer(INITIAL_STATE, { type: 'LOAD_EXAMPLE' }),
      activeTab: 'runway',
      currency: 'CAD',
      company: { preMoney: 12_500_000, founderOwnershipPct: 62.5 },
      runway: {
        cashOnHand: 0, monthlyBurn: 45_001, monthlyInflows: 5_000, pendingAwardAmount: 1_200_000,
        pendingTiming: '6-12', milestoneMonth: 24, exactReceiptMonth: 9,
      },
    }
    const code = encodeShareCode(state)
    expect(code).toMatch(/^[a-z0-9.-]+$/)
    expect(withoutIds(parseShareCode(code)!)).toEqual(withoutIds(state))
  })

  it.each(['zz5', 'tr-chabc', 'cujpy', 'fo101', 'ms99', 'wt7', 'eq'])('rejects the damaged link "%s"', code => {
    expect(parseShareCode(code)).toBeNull()
  })
})
