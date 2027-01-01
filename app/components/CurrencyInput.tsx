import NumberField from './NumberField'
import type { Currency } from '../lib/types'
import { getCurrencySymbol } from '../lib/formatters'

interface Props {
  label?: string
  value: number
  currency: Currency
  onChange: (n: number) => void
  hint?: string
  ariaLabel?: string
  className?: string
}

export default function CurrencyInput({ value, currency, onChange, ...field }: Props) {
  const prefix = getCurrencySymbol(currency)
  return (
    <NumberField
      {...field}
      kind="money"
      value={value === 0 ? null : value}
      prefix={prefix}
      placeholder={`${prefix}0`}
      onChange={n => onChange(n ?? 0)}
    />
  )
}
