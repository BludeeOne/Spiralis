/** useKeyShapes.ts — the ways to play a chord on the piano, and which one is on screen. It starts with both hands */
import { useEffect, useState } from 'react'

import { getKeyShapes } from '../api'
import type { KeyShape, PitchClass } from '../types'

/** Give the component a key made of the chord, or it shows the last chord's shapes until the new ones load. */
export function useKeyShapes(root: PitchClass, suffix: string) {
  const [shapes, setShapes] = useState<KeyShape[]>([])
  const [at, setAt] = useState(0)

  useEffect(() => {
    let stale = false
    getKeyShapes(root, suffix)
      .then((found) => {
        if (stale) return
        setShapes(found)
        setAt(found.length - 1) // the easy ones are to its left
      })
      .catch(() => {}) // no picture; the page says so itself when the backend is gone
    return () => { stale = true }
  }, [root, suffix])

  return { shapes, at, setAt }
}

/** The lowest note of a shape, whichever hand has it. */
export const lowestKey = ({ left, right }: KeyShape) => (left[0] ?? right[0]).midi
