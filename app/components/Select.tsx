import { useId } from 'react'
import { DropdownMenu } from 'radix-ui'
import './Menu.css'

interface Props<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
  hideLabel?: boolean
}

// Built on DropdownMenu rather than Radix Select, which cannot animate its closing
export default function Select<T extends string>({ value, options, onChange, label, hideLabel }: Props<T>) {
  const id = useId()
  const selected = options.find(o => o.value === value)

  return (
    <div className="select">
      <span id={`${id}-label`} className={hideLabel ? 'select__label--hidden' : 'form-field__label'}>{label}</span>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger className="select__trigger" aria-labelledby={`${id}-label ${id}-value`}>
          <span id={`${id}-value`} key={value} className="fade">{selected?.label}</span>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu menu--match-trigger" align="start" sideOffset={4}>
            <DropdownMenu.RadioGroup
              value={value}
              onValueChange={next => {
                const option = options.find(o => o.value === next)
                if (option && option.value !== value) onChange(option.value)
              }}
            >
              {options.map(o => (
                <DropdownMenu.RadioItem key={o.value} value={o.value} className="menu__item">
                  {o.label}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
