import NumberField from './NumberField'
import { parseMonths } from '../lib/validators'

interface Props {
  label?: string
  value: number | null
  onChange: (n: number | null) => void
  hint?: string
}

/** Whole months 1–60, or blank (null). Out-of-range values snap to the nearest limit on blur. */
export default function MonthInput({ value, onChange, ...field }: Props) {
  return (
    <NumberField
      {...field}
      value={value}
      display={value === null ? '' : String(value)}
      parse={parseMonths}
      onChange={onChange}
      invalidValue={null}
      errorMessage={() => 'Enter a whole number of months, from 1 to 60.'}
      onValidBlur={() => {
        if (value !== null && (value < 1 || value > 60)) onChange(Math.min(60, Math.max(1, value)))
      }}
      placeholder="Month"
    />
  )
}
