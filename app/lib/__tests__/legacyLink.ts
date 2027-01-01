import type { AppState } from '../types'

/** Builds the older `?model=` link format, which the app still reads but no longer writes. */
export function encodeState(state: AppState): string {
  return btoa(JSON.stringify({ version: 1, ...state }))
}
