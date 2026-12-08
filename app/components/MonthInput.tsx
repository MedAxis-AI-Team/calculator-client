import NumericFormField from './NumericFormField'

interface Props {
  label?: string
  value: number | null
  onChange: (n: number | null) => void
  hint?: string
}

/** Whole months 1–60, or blank (null). Out-of-range values snap to the nearest limit on blur. */
export default function MonthInput({ label, value, onChange, hint }: Props) {
  return (
    <NumericFormField
      label={label}
      hint={hint}
      value={value ?? ''}
      decimalScale={0}
      allowNegative={false}
      placeholder="Month"
      onValueChange={({ floatValue }, { source }) => {
        if (source === 'event') onChange(floatValue ?? null)
      }}
      onBlur={() => {
        if (value !== null && (value < 1 || value > 60)) onChange(Math.min(60, Math.max(1, value)))
      }}
    />
  )
}
