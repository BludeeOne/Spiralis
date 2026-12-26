/** useLoops.ts — a style's progressions in the current key, with the notes to play for each chord */
import { useEffect, useState } from 'react'

import { getProgressions } from '../api'
import type { KeyInfo, Suggestion } from '../types'
import { strumFinder } from './chordStrum'
import type { WalkNote } from './scaleWalk'
import type { Style } from './styles'
import { useTuning } from './tunings'

export interface LoopChord extends Suggestion {
  notes: WalkNote[]
}

/** Null until they have loaded, or when they can't be. */
export function useLoops(style: Style | null, keyInfo: KeyInfo | null, piano: boolean, capo: number, frets: number): LoopChord[][] | null {
  const tuning = useTuning()
  const [loops, setLoops] = useState<LoopChord[][] | null>(null)
  const tonic = keyInfo?.tonic
  const mode = keyInfo?.mode

  useEffect(() => {
    if (!style || tonic === undefined || !mode) {
      setLoops(null)
      return
    }

    let stale = false
    const load = async () => {
      const found = await getProgressions(style, tonic, mode)
      const strum = strumFinder({ piano, tuning, capo, frets }) // the loops share their chords
      return Promise.all(found.map((loop) => Promise.all(loop.map(async (chord) => ({
        ...chord, notes: await strum(chord),
      })))))
    }
    load()
      .then((ready) => { if (!stale) setLoops(ready) })
      .catch(() => { if (!stale) setLoops(null) }) // the page says so itself when the backend is gone
    return () => { stale = true }
  }, [style, tonic, mode, piano, tuning, capo, frets])

  return loops
}
