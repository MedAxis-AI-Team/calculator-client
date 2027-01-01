import NumberField from './NumberField'

interface Props {
  label?: string
  value: number
  onChange: (n: number) => void
  hint?: string
}

export default function PercentInput({ value, onChange, ...field }: Props) {
  return (
    <NumberField
      {...field}
      kind="percent"
      value={value === 0 ? null : value}
      placeholder="0%"
      onChange={n => onChange(n ?? 0)}
      onBlur={() => {
        if (value > 100) onChange(100)
      }}
    />
  )
}
