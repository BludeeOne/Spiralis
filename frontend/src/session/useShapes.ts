/** useShapes.ts — the ways to finger a chord that fit on the neck above the capo */
import { useEffect, useState } from 'react'

import { getShapes } from '../api'
import type { ChordShape, PitchClass } from '../types'
import { fitsNeck } from './chordShape'
import { useTuning } from './tunings'

/** Give the component a key made of the chord, the capo and the tuning, or it shows the last chord's shapes until the new ones load. */
export function useShapes(root: PitchClass, suffix: string, capo: number, frets: number): ChordShape[] {
  const { name: tuning } = useTuning()
  const [shapes, setShapes] = useState<ChordShape[]>([])

  useEffect(() => {
    let stale = false
    // the hand plays the chord that sounds this much lower without the capo
    getShapes((root - capo + 24) % 12, suffix, tuning)
      .then((found) => { if (!stale) setShapes(found) })
      .catch(() => {}) // no diagram; the page says so itself when the backend is gone
    return () => { stale = true }
  }, [root, suffix, capo, tuning])

  return shapes.filter((shape) => fitsNeck(shape, frets - capo))
}
