import type { ReactNode } from 'react'
import { Tabs as Primitive } from 'radix-ui'
import type { ActiveTab } from '../lib/types'
import './Tabs.css'

interface Props {
  activeTab: ActiveTab
  onSwitch: (tab: ActiveTab) => void
  /** Rendered at the right end of the tab row */
  actions?: ReactNode
  panels: Record<ActiveTab, ReactNode>
  panelsRef?: React.Ref<HTMLDivElement>
}

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'funding_mix', label: 'Funding Mix' },
  { id: 'runway',      label: 'Runway' },
]

export default function Tabs({ activeTab, onSwitch, actions, panels, panelsRef }: Props) {
  return (
    <Primitive.Root value={activeTab} onValueChange={next => onSwitch(next as ActiveTab)}>
      <div className="tabs">
        <Primitive.List className="tabs__list" aria-label="Calculator tabs">
          {TABS.map(tab => (
            <Primitive.Trigger key={tab.id} value={tab.id} className="tabs__item">{tab.label}</Primitive.Trigger>
          ))}
        </Primitive.List>
        {actions}
      </div>
      <div ref={panelsRef}>
        {TABS.map(tab => (
          <Primitive.Content key={tab.id} value={tab.id}>{panels[tab.id]}</Primitive.Content>
        ))}
      </div>
    </Primitive.Root>
  )
}
