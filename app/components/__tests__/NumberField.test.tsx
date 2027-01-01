import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import CurrencyInput from '../CurrencyInput'
import MonthInput from '../MonthInput'

function setup(kind: 'money' | 'month') {
  const onChange = vi.fn()
  function Field() {
    const [money, setMoney] = useState(0)
    const [month, setMonth] = useState<number | null>(null)
    return (
      <>
        {kind === 'money'
          ? <CurrencyInput label="Field" currency="USD" value={money} onChange={n => { setMoney(n); onChange(n) }} />
          : <MonthInput label="Field" value={month} onChange={n => { setMonth(n); onChange(n) }} />}
        <button onClick={() => setMoney(45_000)}>external</button>
      </>
    )
  }
  render(<Field />)
  return { onChange, input: screen.getByLabelText('Field'), user: userEvent.setup() }
}

describe('money field', () => {
  it('groups digits while typing and ignores letters and typed commas', async () => {
    const { input, user, onChange } = setup('money')
    await user.type(input, '12x0,0000')
    expect(input).toHaveValue('$1,200,000')
    expect(onChange).toHaveBeenLastCalledWith(1_200_000)
  })

  it.each([['1.2', 'm', '$1,200,000'], ['250', 'K', '$250,000']])('expands %s%s as it is typed', async (digits, suffix, shown) => {
    const { input, user } = setup('money')
    await user.type(input, digits + suffix)
    expect(input).toHaveValue(shown)
  })

  it('expands shorthand that arrives without a key event, as on phone keyboards', () => {
    const { input, onChange } = setup('money')
    fireEvent.change(input, { target: { value: '$1.2m' } })
    expect(onChange).toHaveBeenLastCalledWith(1_200_000)
    expect(input).toHaveValue('$1,200,000')
  })

  it.each([['1.2M', '$1,200,000'], ['$400,000', '$400,000'], ['45,000.75', '$45,001']])('reads pasted %s', async (pasted, shown) => {
    const { input, user } = setup('money')
    await user.click(input)
    await user.paste(pasted)
    await user.tab()
    expect(input).toHaveValue(shown)
  })

  it('rejects an ambiguous paste with a message and changes nothing', async () => {
    const { input, user, onChange } = setup('money')
    await user.click(input)
    await user.paste('1.200,50')
    expect(screen.getByRole('alert')).toHaveTextContent('was not pasted')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows a value set from outside', async () => {
    const { input, user } = setup('money')
    await user.type(input, '99')
    await user.click(screen.getByText('external'))
    expect(input).toHaveValue('$45,000')
  })
})

describe('month field', () => {
  it('treats 8.5 as an error and counts it as blank', async () => {
    const { input, user, onChange } = setup('month')
    await user.type(input, '8.5')
    await user.tab()
    expect(input).toHaveValue('8.5')
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('alert')).toHaveTextContent('whole number of months')
  })

  it('snaps an out-of-range whole number on blur', async () => {
    const { input, user } = setup('month')
    await user.type(input, '75')
    await user.tab()
    expect(input).toHaveValue('60')
  })
})
