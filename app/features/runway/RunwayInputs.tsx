import type { RunwayState, PendingTiming, Currency, AppAction } from '../../lib/types'
import CurrencyInput from '../../components/CurrencyInput'
import InfoTip from '../../components/InfoTip'
import MonthInput from '../../components/MonthInput'
import Select from '../../components/Select'
import './RunwayInputs.css'

const TIMING_OPTIONS: { value: PendingTiming; label: string }[] = [
  { value: '1-3',       label: '1–3 months' },
  { value: '3-6',       label: '3–6 months' },
  { value: '6-12',      label: '6–12 months' },
  { value: 'uncertain', label: 'Uncertain / not applied yet' },
]

interface Props {
  runway: RunwayState
  currency: Currency
  dispatch: React.Dispatch<AppAction>
}

export default function RunwayInputs({ runway, currency, dispatch }: Props) {
  function setField(field: keyof RunwayState, value: number | string | null) {
    dispatch({ type: 'SET_RUNWAY_FIELD', field, value })
  }

  return (
    <section className="runway-inputs">
      <h2 className="runway-inputs__title">Runway Inputs</h2>
      <div className="runway-inputs__grid">
        <CurrencyInput label="Cash on hand"    value={runway.cashOnHand}    currency={currency} onChange={v => setField('cashOnHand', v)}
          hint="Your current bank balance and liquid reserves"
        />
        <CurrencyInput label="Monthly burn"    value={runway.monthlyBurn}   currency={currency} onChange={v => setField('monthlyBurn', v)}
          hint="Average monthly cash outflows including payroll, operations, and R&D"
        />
        <CurrencyInput label="Monthly inflows" value={runway.monthlyInflows} currency={currency} onChange={v => setField('monthlyInflows', v)}
          hint="Revenue, contracts, or other recurring cash in"
        />
      </div>

      <div className="runway-inputs__award">
        <h3 className="runway-inputs__award-title">Pending Award (optional)</h3>
        <div className="runway-inputs__grid">
          <CurrencyInput label="Expected amount" value={runway.pendingAwardAmount} currency={currency} onChange={v => setField('pendingAwardAmount', v)}
            hint="Expected grant, tax credit, or non-dilutive award amount"
          />
          <Select
            label="Expected timing"
            value={runway.pendingTiming}
            options={TIMING_OPTIONS}
            onChange={v => setField('pendingTiming', v)}
          />
          <MonthInput label="Expected cash receipt month" value={runway.exactReceiptMonth} onChange={v => setField('exactReceiptMonth', v)}
            hint="Enter the month you expect grant cash to be available for project costs."
          />
        </div>
        <InfoTip title="How pending awards are counted">
          <p>Pending awards are shown as a secondary scenario. They are not included in your primary runway.</p>
        </InfoTip>
      </div>
    </section>
  )
}
