import { ToggleGroup } from 'radix-ui'
import type { Currency } from '../lib/types'
import './CurrencySelector.css'

const CURRENCIES: Currency[] = ['USD', 'CAD', 'EUR', 'GBP']

interface Props {
  currency: Currency
  onChange: (c: Currency) => void
}

export default function CurrencySelector({ currency, onChange }: Props) {
  return (
    <ToggleGroup.Root
      type="single"
      className="currency-selector"
      aria-label="Currency"
      value={currency}
      // Radix reports '' when the active item is clicked again; a currency must always stay selected
      onValueChange={next => onChange(CURRENCIES.find(c => c === next) ?? currency)}
    >
      {CURRENCIES.map(c => (
        <ToggleGroup.Item
          key={c}
          value={c}
          className={`currency-selector__btn${currency === c ? ' currency-selector__btn--active' : ''}`}
        >
          {c}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
