import { useEffect } from 'react'
import type { AppAction } from '../lib/types'
import { parseSharedState } from '../lib/validators'
import { parseShareCode } from '../lib/shareCode'

export function useUrlHydration(dispatch: React.Dispatch<AppAction>): void {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('s')
    // `model` is the older long format; links already sent out must keep working
    const legacy = params.get('model')
    const parsed = code ? parseShareCode(code) : legacy ? parseSharedState(legacy) : null
    if (parsed) dispatch({ type: 'HYDRATE_FROM_URL', state: parsed })
  // dispatch from useReducer is stable, so it is safe to omit from deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
