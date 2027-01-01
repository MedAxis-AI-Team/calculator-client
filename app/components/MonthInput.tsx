import NumberField from './NumberField'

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
      kind="months"
      value={value}
      placeholder="Month"
      onChange={onChange}
      onBlur={() => {
        if (value !== null && (value < 1 || value > 60)) onChange(Math.min(60, Math.max(1, value)))
      }}
    />
  )
}
