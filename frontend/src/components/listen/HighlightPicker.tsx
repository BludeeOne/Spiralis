/** HighlightPicker.tsx — dropdown of checkboxes for the intervals lit up on the fretboard */
import { useRef, useState, type ReactNode } from 'react'

import { INTERVALS, type Interval } from '../../session/intervals'
import { useDismiss } from '../../session/useDismiss'
import { usePhone } from '../../session/usePhone'

interface Props {
  highlights: Interval[]
  available: Interval[] // the ones the shown scale has
  onHighlights: (highlights: Interval[]) => void
  children?: ReactNode // shown at the end of the menu
}

export function HighlightPicker({ highlights, available, onHighlights, children }: Props) {
  const [open, setOpen] = useState(false)
  const phone = usePhone() // no room for a label beside the button, so it says it itself
  const picker = useRef<HTMLDivElement>(null)

  useDismiss(open, () => setOpen(false), picker)

  // filtering INTERVALS keeps the ticks in 3rd, 5th, 7th, 9th order
  const toggle = (name: Interval) =>
    onHighlights(INTERVALS.map((i) => i.name).filter((n) => highlights.includes(n) !== (n === name)))

  const shown = highlights.filter((name) => available.includes(name))

  return (
    <div className="highlight-picker" ref={picker}>
      <span id="highlight-label">Highlight</span>
      <button
        type="button"
        id="highlight-value"
        className="ink-select"
        aria-labelledby="highlight-label highlight-value"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {shown.join(', ') || (phone ? 'Highlight' : 'None')}
      </button>
      {open && (
        <div className="highlight-menu" role="group" aria-labelledby="highlight-label">
          {INTERVALS.map(({ name, color }) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={highlights.includes(name)}
                disabled={!available.includes(name)}
                onChange={() => toggle(name)}
               
              />
              <i style={{ background: color }} /> {name}
              {!available.includes(name) && <small>not in this scale</small>}
            </label>
          ))}
          {children}
        </div>
      )}
    </div>
  )
}
