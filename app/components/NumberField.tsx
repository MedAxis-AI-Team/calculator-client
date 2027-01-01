import { useId, useRef, useState } from 'react'
import './FormField.css'

interface Props {
  value: number | null
  /** Text shown while the field is not being edited */
  display: string
  parse: (raw: string) => number | null
  onChange: (n: number | null) => void
  /** Value to apply while the text is unreadable; omit to fall back to the value from before editing */
  invalidValue?: null
  errorMessage: (keptDisplay: string) => string
  onValidBlur?: () => void
  label?: string
  hint?: string
  ariaLabel?: string
  className?: string
  placeholder?: string
}

/**
 * Text input for money and month values that reports unreadable entries instead of
 * silently dropping characters, which is what masked inputs do with "1.2M" or "8.5".
 */
export default function NumberField({
  value, display, parse, onChange, invalidValue, errorMessage, onValidBlur,
  label, hint, ariaLabel, className = 'form-field__input', placeholder,
}: Props) {
  const id = useId()
  const valueBeforeEdit = useRef(value)
  // `for` ties the typed text to the value it produced, so an outside change (example, shared link) discards it
  const [draft, setDraft] = useState<{ text: string; for: number | null } | null>(null)
  const [showError, setShowError] = useState(false)
  const text = draft && draft.for === value ? draft.text : null
  const isInvalid = (t: string) => t.trim() !== '' && parse(t) === null

  function handleChange(next: string) {
    setShowError(false)
    const parsed = next.trim() === '' ? null : parse(next)
    const applied = isInvalid(next) ? (invalidValue === undefined ? value : invalidValue) : parsed
    setDraft({ text: next, for: applied })
    if (applied !== value) onChange(applied)
  }

  function handleBlur() {
    if (text === null || !isInvalid(text)) {
      setDraft(null)
      onValidBlur?.()
      return
    }
    const kept = invalidValue === undefined ? valueBeforeEdit.current : invalidValue
    setDraft({ text, for: kept })
    setShowError(true)
    if (kept !== value) onChange(kept)
  }

  const error = showError && text !== null ? errorMessage(display) : null

  return (
    <div className="form-field">
      {label && <label className="form-field__label" htmlFor={id}>{label}</label>}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        className={className}
        value={text ?? display}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
        onFocus={e => {
          valueBeforeEdit.current = value
          if (text !== null) return
          // Edit the bare number: typing into "$400,000" would otherwise produce broken comma grouping
          const plain = value === null || display === '' ? '' : String(value)
          e.currentTarget.value = plain
          e.currentTarget.select()
          setDraft({ text: plain, for: value })
        }}
        onChange={e => handleChange(e.target.value)}
        onBlur={handleBlur}
      />
      {error && <span id={`${id}-error`} role="alert" className="form-field__error">{error}</span>}
      {hint && <span className="form-field__hint">{hint}</span>}
    </div>
  )
}
