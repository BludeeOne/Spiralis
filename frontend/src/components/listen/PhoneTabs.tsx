/** PhoneTabs.tsx — the bar at the bottom of a phone that turns between the Listen page's three parts */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { star } from './star'
import type { PhoneTab } from './phoneTab'

const TABS: { tab: PhoneTab; label: string; icon: ReactNode }[] = [
  { tab: 'chart', label: 'Star chart', icon: <path d={star(.2)} transform="translate(12 12) scale(11)" fill="currentColor" stroke="none" /> },
  { tab: 'fretboard', label: 'Fretboard', icon: <><path d="M2 5h20M2 12h20M2 19h20M7 3v18M14.5 3v18" /><circle cx="10.8" cy="12" r="2.6" fill="currentColor" /></> },
  { tab: 'tuner', label: 'Tuner', icon: <path d="M8 2v7a4 4 0 0 0 8 0V2M12 13v9" /> },
]

// in place of the star chart, when the settings say so
const SHAPES = { label: 'Chords', icon: <><path d="M4 4h16M4 12h16M4 20h16M4 4v16M12 4v16M20 4v16" /><circle cx="12" cy="8" r="2.6" fill="currentColor" /></> }

export function PhoneTabs({ current, shapes }: { current: PhoneTab; shapes: boolean }) {
  return (
    <nav className="phone-tabs" aria-label="Listen">
      {TABS.map((each) => (shapes && each.tab === 'chart' ? { ...each, ...SHAPES } : each)).map(({ tab, label, icon }) => (
        <Link key={tab} to={{ hash: tab }} aria-current={tab === current ? 'page' : undefined} onClick={() => scrollTo(0, 0)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
          {label}
        </Link>
      ))}
    </nav>
  )
}
