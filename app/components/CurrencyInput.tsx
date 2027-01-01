import NumberField from './NumberField'
import type { Currency } from '../lib/types'
import { getCurrencySymbol } from '../lib/formatters'
import { parseAmount } from '../lib/validators'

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
      value={value}
      display={value === 0 ? '' : `${prefix}${value.toLocaleString('en-US')}`}
      parse={parseAmount}
      onChange={n => onChange(n ?? 0)}
      errorMessage={kept => `Enter an amount like 1,200,000 or 1.2M. Results still use ${kept || `${prefix}0`}.`}
      placeholder={`${prefix}0`}
    />
  )
}
