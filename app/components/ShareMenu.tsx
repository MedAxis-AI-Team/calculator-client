import { useState } from 'react'
import './Select.css'

interface Props {
  copied: 'share' | 'summary' | null
  onCopyLink: () => void
  onEmail: () => void
  onCopySummary: () => void
}

const LABELS = { share: 'Link copied', summary: 'Summary copied' }

export default function ShareMenu({ copied, onCopyLink, onEmail, onCopySummary }: Props) {
  const [open, setOpen] = useState(false)
  const items = [
    { title: 'Copy link', description: 'Reopens this model with your numbers', run: onCopyLink },
    { title: 'Email', description: 'Opens a draft with the summary and link', run: onEmail },
    { title: 'Copy summary', description: 'Short text to paste anywhere', run: onCopySummary },
  ]

  return (
    <div
      className="select__anchor"
      onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
    >
      <button
        type="button"
        className={`page-actions__btn${copied ? ' page-actions__btn--copied' : ''}`}
        aria-expanded={open}
        onClick={e => {
          e.currentTarget.focus()
          setOpen(!open)
        }}
      >
        <span aria-live="polite">{copied ? LABELS[copied] : 'Share'}</span>
      </button>
      {open && (
        // preventDefault keeps focus on the trigger, so Safari's blur cannot close the menu before the click lands
        <div className="menu menu--end" onMouseDown={e => e.preventDefault()}>
          {items.map(item => (
            <button
              key={item.title}
              type="button"
              className="menu__item"
              onClick={() => {
                setOpen(false)
                item.run()
              }}
            >
              {item.title}
              <span className="menu__description">{item.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
