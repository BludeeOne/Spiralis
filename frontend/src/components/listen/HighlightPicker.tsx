/** HighlightPicker.tsx — dropdown of checkboxes for the intervals lit up on the fretboard */
import { useEffect, useRef, useState } from 'react'

import { INTERVALS, type Interval } from '../../session/intervals'

interface Props {
  highlights: Interval[]
  available: Interval[] // the ones the shown scale has
  onHighlights: (highlights: Interval[]) => void
}

export function HighlightPicker({ highlights, available, onHighlights }: Props) {
  const [open, setOpen] = useState(false)
  const picker = useRef<HTMLDivElement>(null)

  // close on Escape or a click anywhere else
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!picker.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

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
        className="fretboard-value"
        aria-labelledby="highlight-label highlight-value"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {shown.join(', ') || 'None'}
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
                style={{ accentColor: color }}
              />
              <i style={{ background: color }} /> {name}
              {!available.includes(name) && <small>not in this scale</small>}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
