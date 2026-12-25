/** HighlightPicker.tsx — dropdown of checkboxes for the root and the intervals lit up on the fretboard or the piano */
import { useRef, useState, type ReactNode } from 'react'

import { INTERVALS, ROOT, type Highlight, type Interval } from '../../session/intervals'
import { useDismiss } from '../../session/useDismiss'
import { usePhone } from '../../session/usePhone'

const CHOICES = [ROOT, ...INTERVALS]

interface Props {
  highlights: Highlight[]
  available: Interval[] // the ones the shown scale has
  onHighlights: (highlights: Highlight[]) => void
  children?: ReactNode // shown at the end of the menu
}

export function HighlightPicker({ highlights, available, onHighlights, children }: Props) {
  const [open, setOpen] = useState(false)
  const phone = usePhone() // no room for a label beside the button, so it says it itself
  const picker = useRef<HTMLDivElement>(null)

  useDismiss(open, () => setOpen(false), picker)

  const has = (name: Highlight) => name === ROOT.name || available.includes(name)

  // filtering CHOICES keeps the ticks in Root, 3rd, 5th, 7th, 9th order
  const toggle = (name: Highlight) =>
    onHighlights(CHOICES.map((i) => i.name).filter((n) => highlights.includes(n) !== (n === name)))

  // on a phone, Root alone is how it always starts, so the button keeps its name
  const shown = highlights.filter((name) => has(name) && !(phone && name === ROOT.name))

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
          {CHOICES.map(({ name, color }) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={highlights.includes(name)}
                disabled={!has(name)}
                onChange={() => toggle(name)}
               
              />
              <i style={{ background: color }} /> {name}
              {!has(name) && <small>not in this scale</small>}
            </label>
          ))}
          {children}
        </div>
      )}
    </div>
  )
}
