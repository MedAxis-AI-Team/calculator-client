import type { Currency, MilestoneResult } from './types'

/** Returns the currency prefix symbol for a given currency code (e.g. 'USD' → '$'). */
export function getCurrencySymbol(currency: Currency): string {
  const symbols: Record<Currency, string> = { USD: '$', CAD: 'CA$', EUR: '€', GBP: '£' }
  return symbols[currency] ?? '$'
}

/** Formats a number as a compact currency string (e.g. 1500000 → '$1.5M', 45000 → '$45K'). */
export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  const symbol = getCurrencySymbol(currency)
  if (value >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${symbol}${(value / 1_000).toFixed(0)}K`
  return `${symbol}${value.toLocaleString()}`
}

/** Formats a percentage to one decimal place (e.g. 13.04 → '13.0%'). */
export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`
}

/** Formats a month count to one decimal place, returning '∞' for Infinity. */
export function formatMonths(value: number): string {
  if (value === Infinity) return '∞'
  return `${value.toFixed(1)} mo`
}

/** Formats a date as 'Mon YYYY' (e.g. 'Jun 2026'), returning 'n/a' for null. */
export function formatDate(date: Date | null): string {
  if (!date) return 'n/a'
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

/** Signed balance as founder-facing text: positive → remaining, negative → still needed. */
export function describeBalance(value: number, currency: Currency = 'USD'): string {
  return value < 0
    ? `${formatCurrency(-value, currency)} still needed`
    : `${formatCurrency(value, currency)} remaining`
}

/** Shared wording for the milestone card and Copy Summary so both always say the same thing. */
export function describeMilestone(m: MilestoneResult, currency: Currency = 'USD'): { baseline: string; notes: string[] } {
  const fmt = (v: number) => formatCurrency(v, currency)
  const baseline = describeBalance(m.baselineBalance, currency)
  const a = m.award

  if (a.status === 'none') return { baseline, notes: [] }
  if (a.status === 'uncertain') {
    return { baseline, notes: ['Pending award excluded: receipt timing is uncertain.'] }
  }
  if (a.status === 'after_milestone') {
    return { baseline, notes: [`Pending award excluded: cash expected in month ${a.receiptMonth}, after your milestone.`] }
  }

  const withAward = describeBalance(a.withAwardBalance, currency)
  if (a.bridge > 0) {
    return {
      baseline,
      notes: [
        `With a ${fmt(a.bridge)} bridge and the ${fmt(a.awardAmount)} award in month ${a.receiptMonth}: ${withAward}.`,
        'Conditional on raising the bridge and receiving the award as modeled.',
      ],
    }
  }
  if (a.cashAtReceipt === 0) {
    return {
      baseline,
      notes: [`Cash reaches ${fmt(0)} at receipt (month ${a.receiptMonth}).`, `With the ${fmt(a.awardAmount)} award: ${withAward}.`],
    }
  }
  return { baseline, notes: [`With the ${fmt(a.awardAmount)} award in month ${a.receiptMonth}: ${withAward}.`] }
}
