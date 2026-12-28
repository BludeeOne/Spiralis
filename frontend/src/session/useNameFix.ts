/** useNameFix.ts — on a phone, the big chord name opens the panel that fixes the chord */
import { useRef, useState, type RefObject } from 'react'

export interface NameFix {
  button: RefObject<HTMLButtonElement>
  open: boolean
  toggle: () => void
}

export function useNameFix(chords: number, selected: number | null, onSelect: (i: number | null) => void): NameFix & { close: () => void } {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const wasLive = useRef(false)

  const close = () => {
    if (wasLive.current) onSelect(null)
    wasLive.current = false
    setOpen(false)
  }

  // picks the chord playing now, so that it stays on screen while the next ones come in
  const toggle = () => {
    if (open) return close()
    wasLive.current = selected === null
    if (selected === null) onSelect(chords - 1)
    setOpen(true)
  }

  return { button, open: open && selected !== null && selected < chords, toggle, close }
}
