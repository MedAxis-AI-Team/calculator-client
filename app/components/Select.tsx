import { useId, useState } from 'react'
import './Select.css'

interface Props<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
  hideLabel?: boolean
}

/** Dropdown styled like the rest of the form, following the ARIA select-only combobox pattern. */
export default function Select<T extends string>({ value, options, onChange, label, hideLabel }: Props<T>) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const selectedIndex = options.findIndex(o => o.value === value)

  function show() {
    setActive(selectedIndex)
    setOpen(true)
  }

  function choose(index: number) {
    setOpen(false)
    if (options[index].value !== value) onChange(options[index].value)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Tab') return setOpen(false)
    const moves: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last }
    if (e.key in moves) setActive(moves[e.key])
    else if (e.key === 'Enter' || e.key === ' ') choose(active)
    else if (e.key === 'Escape') setOpen(false)
    else return
    e.preventDefault()
  }

  return (
    <div className="select">
      <span id={`${id}-label`} className={hideLabel ? 'select__label--hidden' : 'form-field__label'}>{label}</span>
      <div className="select__anchor">
        <button
          type="button"
          role="combobox"
          className="select__trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={open ? `${id}-${active}` : undefined}
          onClick={e => {
            // Safari does not focus buttons on click, and closing relies on blur
            e.currentTarget.focus()
            if (open) setOpen(false)
            else show()
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => setOpen(false)}
        >
          {options[selectedIndex]?.label}
        </button>
        <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="menu" hidden={!open}>
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={`menu__item${i === active ? ' menu__item--active' : ''}`}
              onMouseDown={e => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
