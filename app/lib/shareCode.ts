import { INITIAL_STATE, newId } from './reducer'
import { parseAmount, parseMonths, parsePercent, toMonth } from './validators'
import type { AppState, Currency, FundingSourceType, PendingTiming } from './types'

// Short share links look like "tr-eq1200k-ms12-rc11": two-letter key then value, "-" between.
// Only values that differ from the defaults are written, so changing INITIAL_STATE changes what old short links show.
const SOURCE_KEYS: Record<FundingSourceType, string> = {
  equity: 'eq', safe: 'sf', convertible_note: 'cn', public_grant: 'gr',
  rd_tax_credit: 'tc', foundation_award: 'fa', operating_revenue: 'rv',
}
const TIMING_CODES: Record<PendingTiming, string> = { '1-3': '1', '3-6': '3', '6-12': '6', uncertain: '0' }
const CURRENCIES: Currency[] = ['USD', 'CAD', 'EUR', 'GBP']

const amount = (n: number) => (n !== 0 && n % 1000 === 0 ? `${n / 1000}k` : String(n))
const keyFor = <T extends string>(map: Record<T, string>, code: string) =>
  (Object.keys(map) as T[]).find(k => map[k] === code)

export function encodeShareCode(state: AppState): string {
  const { company, runway } = state
  const d = INITIAL_STATE
  const tokens = [state.activeTab === 'runway' ? 'tr' : 'tf']
  const add = (key: string, changed: boolean, value: string) => { if (changed) tokens.push(key + value) }

  add('cu', state.currency !== d.currency, state.currency.toLowerCase())
  add('pm', company.preMoney !== d.company.preMoney, amount(company.preMoney))
  add('fo', company.founderOwnershipPct !== d.company.founderOwnershipPct, String(company.founderOwnershipPct))
  for (const s of state.fundingSources) tokens.push(SOURCE_KEYS[s.type] + amount(s.amount))
  add('ch', runway.cashOnHand !== d.runway.cashOnHand, amount(runway.cashOnHand))
  add('bn', runway.monthlyBurn !== d.runway.monthlyBurn, amount(runway.monthlyBurn))
  add('in', runway.monthlyInflows !== d.runway.monthlyInflows, amount(runway.monthlyInflows))
  add('aw', runway.pendingAwardAmount !== d.runway.pendingAwardAmount, amount(runway.pendingAwardAmount))
  add('wt', runway.pendingTiming !== d.runway.pendingTiming, TIMING_CODES[runway.pendingTiming])
  add('ms', runway.milestoneMonth !== null, String(runway.milestoneMonth))
  add('rc', runway.exactReceiptMonth !== null, String(runway.exactReceiptMonth))
  return tokens.join('-')
}

/** Returns null for any unreadable token, so a damaged link falls back to the default state. */
export function parseShareCode(code: string): AppState | null {
  const state: AppState = {
    ...INITIAL_STATE,
    company: { ...INITIAL_STATE.company },
    runway: { ...INITIAL_STATE.runway },
    fundingSources: [],
  }
  const money: Record<string, (n: number) => void> = {
    pm: n => { state.company.preMoney = n },
    ch: n => { state.runway.cashOnHand = n },
    bn: n => { state.runway.monthlyBurn = n },
    in: n => { state.runway.monthlyInflows = n },
    aw: n => { state.runway.pendingAwardAmount = n },
  }

  for (const token of code.split('-')) {
    const key = token.slice(0, 2)
    const value = token.slice(2)
    const source = keyFor(SOURCE_KEYS, key)

    if (token === 'tr' || token === 'tf') {
      state.activeTab = token === 'tr' ? 'runway' : 'funding_mix'
    } else if (source || key in money) {
      const n = parseAmount(value)
      if (n === null) return null
      if (source) state.fundingSources.push({ id: newId(), type: source, amount: n })
      else money[key](n)
    } else if (key === 'cu') {
      const currency = CURRENCIES.find(c => c.toLowerCase() === value)
      if (!currency) return null
      state.currency = currency
    } else if (key === 'fo') {
      const pct = parsePercent(value)
      if (pct === null) return null
      state.company.founderOwnershipPct = pct
    } else if (key === 'wt') {
      const timing = keyFor(TIMING_CODES, value)
      if (!timing) return null
      state.runway.pendingTiming = timing
    } else if (key === 'ms' || key === 'rc') {
      const month = toMonth(parseMonths(value))
      if (month === null) return null
      state.runway[key === 'ms' ? 'milestoneMonth' : 'exactReceiptMonth'] = month
    } else {
      return null
    }
  }
  return state
}
