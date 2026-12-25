/** useLoops.ts — a style's progressions in the current key, with the notes to play for each chord */
import { useEffect, useState } from 'react'

import { getKeyShapes, getProgressions, getShapes } from '../api'
import type { KeyInfo, Suggestion } from '../types'
import { fitsNeck } from './chordShape'
import { chordNotes } from './keyNotes'
import { strumNotes, type WalkNote } from './scaleWalk'
import type { Style } from './styles'

export interface LoopChord extends Suggestion {
  notes: WalkNote[]
}

/** Null until they have loaded, or when they can't be. */
export function useLoops(style: Style | null, keyInfo: KeyInfo | null, piano: boolean, capo: number, frets: number): LoopChord[][] | null {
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
      // the loops share their chords, so each one's shapes are asked for once
      const strums = new Map<string, Promise<WalkNote[]>>()
      const strum = (root: number, suffix: string) => {
        const id = `${root} ${suffix}`
        const known = strums.get(id)
        if (known) return known
        const notes = piano ? getKeyShapes(root, suffix).then((shapes) => chordNotes(shapes[shapes.length - 1])) : getShapes((root - capo + 24) % 12, suffix).then((shapes) => {
          const shape = shapes.find((each) => fitsNeck(each, frets - capo))
          return shape ? strumNotes(shape, capo) : []
        })
        strums.set(id, notes)
        return notes
      }
      return Promise.all(found.map((loop) => Promise.all(loop.map(async (chord) => ({
        ...chord, notes: await strum(chord.root, chord.suffix),
      })))))
    }
    load()
      .then((ready) => { if (!stale) setLoops(ready) })
      .catch(() => { if (!stale) setLoops(null) }) // the page says so itself when the backend is gone
    return () => { stale = true }
  }, [style, tonic, mode, piano, capo, frets])

  return loops
}
