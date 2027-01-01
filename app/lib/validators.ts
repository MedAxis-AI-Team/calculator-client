import type { AppState, ActiveTab, Currency, PendingTiming, FundingSourceType } from './types'

const VALID_TABS: ActiveTab[]          = ['funding_mix', 'runway']
const VALID_CURRENCIES: Currency[]     = ['USD', 'CAD', 'EUR', 'GBP']
const VALID_TIMINGS: PendingTiming[]   = ['1-3', '3-6', '6-12', 'uncertain']
const VALID_TYPES: FundingSourceType[] = [
  'equity', 'safe', 'convertible_note', 'public_grant',
  'rd_tax_credit', 'foundation_award', 'operating_revenue',
]

/** Returns a whole month in [1, 60], or null for anything else (missing, blank, fractional, out of range). */
export function toMonth(v: unknown): number | null {
  return Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 60 ? (v as number) : null
}

/**
 * Reads typed or pasted money such as "$1,200,000.50", "1.2M" or "250K" as whole units.
 * Returns null for anything ambiguous (e.g. "1,2" or "1.200,50") so it is never silently misread.
 */
export function parseAmount(raw: string): number | null {
  const match = raw.trim().match(/^(?:CA\$|\$|€|£)?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)\s*([km])?$/i)
  if (!match) return null
  const multiplier = { k: 1_000, m: 1_000_000 }[match[2]?.toLowerCase() as 'k' | 'm'] ?? 1
  return Math.round(Number(match[1].replaceAll(',', '')) * multiplier)
}

/** Reads a percentage from 0 to 100, rounded to one decimal; anything else returns null. */
export function parsePercent(raw: string): number | null {
  const match = raw.trim().match(/^(\d+(?:\.\d*)?)\s*%?$/)
  const n = match ? Math.round(Number(match[1]) * 10) / 10 : null
  return n !== null && n <= 100 ? n : null
}

/** Reads a whole number of months; decimals and anything non-numeric return null. */
export function parseMonths(raw: string): number | null {
  return /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : null
}

/**
 * Parses and validates a base64-encoded shared state string from the URL `model` param.
 * Returns `null` if the payload is malformed, has an unknown version, or contains invalid enum values —
 * the caller should fall back to default state.
 */
export function parseSharedState(raw: string): AppState | null {
  try {
    const s = JSON.parse(atob(raw)) as Record<string, unknown>
    if (s['version'] !== 1) return null
    if (!VALID_TABS.includes(s['activeTab'] as ActiveTab)) return null
    if (!VALID_CURRENCIES.includes(s['currency'] as Currency)) return null

    const company = s['company'] as Record<string, unknown> | undefined
    if (typeof company?.['preMoney'] !== 'number') return null
    if (typeof company?.['founderOwnershipPct'] !== 'number') return null

    if (!Array.isArray(s['fundingSources'])) return null
    for (const src of s['fundingSources'] as Record<string, unknown>[]) {
      if (!VALID_TYPES.includes(src['type'] as FundingSourceType)) return null
      if (typeof src['amount'] !== 'number' || (src['amount'] as number) < 0) return null
    }

    const runway = s['runway'] as Record<string, unknown> | undefined
    if (!VALID_TIMINGS.includes(runway?.['pendingTiming'] as PendingTiming)) return null

    // Optional fields added after v1 shipped: normalise rather than reject, so legacy links still load
    return {
      ...s,
      runway: { ...runway, milestoneMonth: toMonth(runway?.['milestoneMonth']), exactReceiptMonth: toMonth(runway?.['exactReceiptMonth']) },
    } as unknown as AppState
  } catch {
    return null
  }
}
