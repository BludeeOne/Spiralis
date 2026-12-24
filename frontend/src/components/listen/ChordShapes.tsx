/** ChordShapes.tsx — the ways to finger a chord, one at a time, with arrows to the others. Click one to hear it */
import { useEffect, useState } from 'react'

import { getShapes } from '../../api'
import { fitsNeck } from '../../session/chordShape'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import type { ChordShape, PitchClass } from '../../types'
import { ChordDiagram } from './ChordDiagram'

interface Props {
  root: PitchClass
  suffix: string
  capo: number
  frets: number // how many the guitar has
  onHear: (notes: WalkNote[]) => void
}

/** Give it a key made of the chord and the capo, so that a new chord starts at its first shape. */
export function ChordShapes({ root, suffix, capo, frets, onHear }: Props) {
  const [shapes, setShapes] = useState<ChordShape[]>([])
  const [at, setAt] = useState(0)

  useEffect(() => {
    let stale = false
    // the hand plays the chord that sounds this much lower without the capo
    getShapes((root - capo + 24) % 12, suffix)
      .then((found) => { if (!stale) setShapes(found) })
      .catch(() => {}) // no diagram; the page says so itself when the backend is gone
    return () => { stale = true }
  }, [root, suffix, capo])

  const fitting = shapes.filter((shape) => fitsNeck(shape, frets - capo))
  const several = fitting.length > 1
  const i = Math.min(at, fitting.length - 1) // a shorter neck can leave out the one on screen
  const shape = fitting[i]

  // the empty box keeps the chord's name in place while the shapes load
  return (
    <div className="chord-shapes">
      {shape && (
        <button type="button" className="chord-hear" onClick={() => onHear(strumNotes(shape, capo))}>
          <ChordDiagram key={i} shape={shape} root={root} capo={capo} />
          <svg className="chord-hear-icon" viewBox="0 0 12 12" role="img" aria-label="Hear it"><path d="M2,0l10,6 -10,6Z" /></svg>
        </button>
      )}
      {several && (
        <>
          <button onClick={() => setAt(i - 1)} disabled={i === 0} aria-label="Previous fingering">←</button>
          <button onClick={() => setAt(i + 1)} disabled={i === fitting.length - 1} aria-label="Next fingering">→</button>
          <p aria-live="polite">{i + 1} of {fitting.length}</p>
        </>
      )}
    </div>
  )
}
