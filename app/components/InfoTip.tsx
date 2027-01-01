import { useRef, useState } from 'react'
import { Popover } from 'radix-ui'
import './InfoTip.css'

interface Props {
  title: string
  children: React.ReactNode
}

/** A titled info icon whose explanation opens on mouse hover, or stays open on click or tap. */
export default function InfoTip({ title, children }: Props) {
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The delay lets the pointer cross the gap between the icon and the text without closing it
  const hover = {
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      clearTimeout(timer.current)
      setHovered(true)
    },
    onPointerLeave: () => {
      timer.current = setTimeout(() => setHovered(false), 120)
    },
  }

  return (
    <div className="info-tip">
      <span className="info-tip__title">{title}</span>
      <Popover.Root
        open={pinned || hovered}
        onOpenChange={next => {
          if (next) return
          setPinned(false)
          setHovered(false)
        }}
      >
        <Popover.Trigger
          className="info-tip__button"
          aria-label={`About: ${title}`}
          onClick={e => {
            // Otherwise Radix would toggle a hover-opened tip shut on the first click
            e.preventDefault()
            setPinned(!pinned)
            if (pinned) setHovered(false)
          }}
          {...hover}
        >
          i
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className="menu info-tip__content"
            sideOffset={6}
            collisionPadding={12}
            onOpenAutoFocus={e => e.preventDefault()}
            {...hover}
          >
            {children}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
