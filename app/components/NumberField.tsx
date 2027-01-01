import { useId, useState } from 'react'
import { NumericFormat } from 'react-number-format'
import { parseAmount, parseMonths, parsePercent } from '../lib/validators'
import './FormField.css'

const PARSERS = { money: parseAmount, months: parseMonths, percent: parsePercent }

const HELP = {
  money: 'Enter an amount like 1,200,000 or 1.2M.',
  months: 'Enter a whole number of months, from 1 to 60.',
  percent: 'Enter a percentage from 0 to 100.',
}

interface Props {
  kind: keyof typeof PARSERS
  value: number | null
  onChange: (n: number | null) => void
  prefix?: string
  onBlur?: () => void
  label?: string
  hint?: string
  ariaLabel?: string
  className?: string
  placeholder?: string
}

/**
 * NumericFormat groups digits while typing and blocks everything else. Left alone it would also strip
 * characters out of pasted text ("1.2M" became 12), so pastes are read as a whole and rejected if unclear.
 */
export default function NumberField({
  kind, value, onChange, prefix, onBlur, label, hint, ariaLabel, className = 'form-field__input', placeholder,
}: Props) {
  const id = useId()
  // `for` ties the typed text to the value it produced, so an outside change (example, shared link) discards it
  const [draft, setDraft] = useState<{ text: string; for: number | null } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const typed = draft && draft.for === value ? draft.text : null
  const shown = typed ?? (value === null ? '' : String(value))

  function commit(next: number | null) {
    setDraft(null)
    setError(null)
    if (next !== value) onChange(next)
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').trim()
    if (/^\d+$/.test(pasted)) return
    e.preventDefault()
    const parsed = PARSERS[kind](pasted)
    if (parsed !== null) return commit(parsed)
    const kept = value === null ? 'nothing' : `${prefix ?? ''}${value.toLocaleString('en-US')}`
    setError(`"${pasted}" was not pasted. ${HELP[kind]}${kind === 'money' ? ` Results still use ${kept}.` : ''}`)
  }

  // "1.2m" expands in place. Read from the input's text, not keydown: phone keyboards report no key there
  function handleShorthand(e: React.FormEvent<HTMLDivElement>) {
    if (kind !== 'money' || !(e.target instanceof HTMLInputElement) || !/[km]$/i.test(e.target.value)) return
    const expanded = parseAmount(e.target.value)
    if (expanded === null) return
    // Stops NumericFormat from stripping the letter and reporting the unexpanded number
    e.stopPropagation()
    commit(expanded)
  }

  return (
    <div className="form-field" onChangeCapture={handleShorthand}>
      {label && <label className="form-field__label" htmlFor={id}>{label}</label>}
      <NumericFormat
        id={id}
        className={className}
        value={shown}
        valueIsNumericString
        prefix={prefix}
        suffix={kind === 'percent' ? '%' : undefined}
        thousandSeparator={kind === 'money'}
        // months keeps decimals so "8.5" is shown as an error instead of silently turning into 85
        decimalScale={kind === 'money' ? 2 : kind === 'percent' ? 1 : undefined}
        allowNegative={false}
        inputMode="decimal"
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
        onPaste={handlePaste}
        onValueChange={({ value: text }, { source }) => {
          if (source !== 'event') return
          const invalid = kind === 'months' && text.includes('.')
          const next = text === '' || invalid ? null : kind === 'money' ? Math.round(Number(text)) : Number(text)
          setDraft({ text, for: next })
          setError(null)
          if (next !== value) onChange(next)
        }}
        onBlur={() => {
          if (kind === 'months' && typed?.includes('.')) return setError(HELP.months)
          setDraft(null)
          onBlur?.()
        }}
      />
      {error && <span id={`${id}-error`} role="alert" className="form-field__error">{error}</span>}
      {hint && <span className="form-field__hint">{hint}</span>}
    </div>
  )
}
