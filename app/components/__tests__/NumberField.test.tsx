import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { useState } from 'react'
import CurrencyInput from '../CurrencyInput'
import MonthInput from '../MonthInput'

function Money({ onChange }: { onChange: (n: number) => void }) {
  const [value, setValue] = useState(400_000)
  return (
    <>
      <CurrencyInput label="Cash" currency="USD" value={value} onChange={n => { setValue(n); onChange(n) }} />
      <button onClick={() => setValue(45_000)}>external</button>
    </>
  )
}

function Month({ onChange }: { onChange: (n: number | null) => void }) {
  const [value, setValue] = useState<number | null>(null)
  return <MonthInput label="Month" value={value} onChange={n => { setValue(n); onChange(n) }} />
}

function enter(input: HTMLElement, text: string) {
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: text } })
  fireEvent.blur(input)
}

describe('money field', () => {
  it('formats a pasted K/M amount on blur', () => {
    const onChange = vi.fn()
    render(<Money onChange={onChange} />)
    enter(screen.getByLabelText('Cash'), '1.2M')
    expect(onChange).toHaveBeenLastCalledWith(1_200_000)
    expect(screen.getByLabelText('Cash')).toHaveValue('$1,200,000')
  })

  it('keeps the amount from before editing when the text is unreadable', () => {
    const onChange = vi.fn()
    render(<Money onChange={onChange} />)
    const input = screen.getByLabelText('Cash')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '1' } })
    fireEvent.change(input, { target: { value: '1x' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(400_000)
    expect(input).toHaveValue('1x')
    expect(screen.getByRole('alert')).toHaveTextContent('Results still use $400,000')
  })

  it('drops typed text when the value changes from outside', () => {
    render(<Money onChange={vi.fn()} />)
    enter(screen.getByLabelText('Cash'), 'abc')
    fireEvent.click(screen.getByText('external'))
    expect(screen.getByLabelText('Cash')).toHaveValue('$45,000')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('month field', () => {
  it('treats 8.5 as an error and counts it as blank', () => {
    const onChange = vi.fn()
    render(<Month onChange={onChange} />)
    const input = screen.getByLabelText('Month')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '8' } })
    fireEvent.change(input, { target: { value: '8.5' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(input).toHaveValue('8.5')
    expect(screen.getByRole('alert')).toHaveTextContent('whole number of months')
  })

  it('snaps an out-of-range whole number on blur', () => {
    const onChange = vi.fn()
    render(<Month onChange={onChange} />)
    enter(screen.getByLabelText('Month'), '75')
    expect(onChange).toHaveBeenLastCalledWith(60)
  })
})
