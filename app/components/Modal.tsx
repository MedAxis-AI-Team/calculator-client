import type { ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import './Modal.css'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  description: string
  children?: ReactNode
  actions: ReactNode
}

export default function Modal({ open, onClose, title, description, children, actions }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={next => { if (!next) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal__overlay" />
        <Dialog.Content className="modal">
          <Dialog.Title className="modal__title">{title}</Dialog.Title>
          <Dialog.Description className="modal__description">{description}</Dialog.Description>
          {children}
          <div className="modal__actions">{actions}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
