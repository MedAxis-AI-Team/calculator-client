import type { ReactNode } from 'react'
import CountingNumber from './CountingNumber'
import './ResultCard.css'

type Accent = 'teal' | 'amber' | 'warning'

interface Props {
  label: string
  /** A number counts up or down to its new figure; a string is shown as is */
  value: string | number
  format?: (n: number) => string
  sub?: string
  accent?: Accent
  children?: ReactNode
}

export default function ResultCard({ label, value, format = String, sub, accent = 'teal', children }: Props) {
  return (
    <div className={`result-card result-card--${accent}`}>
      <span className="result-card__label">{label}</span>
      <span className="result-card__value">
        {typeof value === 'number' ? <CountingNumber value={value} format={format} /> : value}
      </span>
      {sub && <span className="result-card__sub">{sub}</span>}
      {children}
    </div>
  )
}
