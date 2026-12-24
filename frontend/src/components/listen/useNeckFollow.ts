/** useNeckFollow.ts — on a phone the neck is wider than the window: this keeps the note being played in sight */
import { useEffect, useRef } from 'react'

import type { WalkNote } from '../../session/scaleWalk'
import { FRET_W, fretX } from './neck'

/** Give the ref to the box the neck slides in. No note leaves the neck where it is. */
export function useNeckFollow(note: WalkNote | undefined, capo: number, leftHanded: boolean) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const neck = box.current?.querySelector('svg')
    if (!note || !box.current || !neck || box.current.scrollWidth <= box.current.clientWidth) return

    const { x, width } = neck.viewBox.baseVal
    const along = (fretX(note.fret - capo) - FRET_W / 2 - x) / width
    const drawn = neck.getBoundingClientRect(), seen = box.current.getBoundingClientRect()
    const noteX = drawn.left + drawn.width * (leftHanded ? 1 - along : along)
    const margin = Math.min(48, seen.width / 8)
    if (noteX > seen.left + margin && noteX < seen.right - margin) return // in sight already

    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    box.current.scrollBy({ left: noteX - (seen.left + seen.width / 2), behavior })
  }, [note, capo, leftHanded])

  return box
}
