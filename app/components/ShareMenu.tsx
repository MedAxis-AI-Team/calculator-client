import { DropdownMenu } from 'radix-ui'
import Button from './Button'
import './Menu.css'

interface Props {
  copied: boolean
  onCopyLink: () => void
  onEmailSummary: () => void
  onCopySummary: () => void
}

export default function ShareMenu({ copied, onCopyLink, onEmailSummary, onCopySummary }: Props) {
  const items = [
    { title: 'Copy link', description: 'A short link that reopens your numbers', run: onCopyLink },
    { title: 'Email summary', description: 'Preview it, then open an email draft', run: onEmailSummary },
    { title: 'Copy summary', description: 'Preview it, then copy the text', run: onCopySummary },
  ]

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button className="share-button">
          <span key={String(copied)} className="fade" aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu menu--wide" align="end" sideOffset={4}>
          {items.map(item => (
            <DropdownMenu.Item key={item.title} className="menu__item" onSelect={item.run}>
              {item.title}
              <span className="menu__description">{item.description}</span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
