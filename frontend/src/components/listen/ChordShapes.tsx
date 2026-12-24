/** ChordShapes.tsx — a chord's name and the ways to finger it, one at a time, with arrows to the others. Click one to hear it */
import { useState, type CSSProperties } from 'react'

import { slashBass } from '../../session/chordShape'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { useShapes } from '../../session/useShapes'
import type { PitchClass } from '../../types'
import { ChordDiagram } from './ChordDiagram'

interface Props {
  name: string
  root: PitchClass
  suffix: string
  capo: number
  frets: number // how many the guitar has
  leftHanded: boolean
  onHear: (notes: WalkNote[]) => void
}

/** Give it a key made of the chord and the capo, so that a new chord starts at its first shape. */
export function ChordShapes({ name, root, suffix, capo, frets, leftHanded, onHear }: Props) {
  const fitting = useShapes(root, suffix, capo, frets)
  const [at, setAt] = useState(0)

  const several = fitting.length > 1
  const i = Math.min(at, fitting.length - 1) // a shorter neck can leave out the one on screen
  const shape = fitting[i]
  const basses = fitting.map((each) => slashBass(name, root, strumNotes(each, capo)[0].midi % 12))

  // the empty box keeps the chord's name in place while the shapes load
  return (
    <>
      <p className="chord-name" style={{ '--letters': name.length } as CSSProperties}>
        {name}
        {/* all of them in one spot, so the arrows stay under the pointer when the name changes */}
        <span className="chord-bass">
          {[...new Set(basses)].map((bass) => <span key={bass} style={{ visibility: bass === basses[i] ? undefined : 'hidden' }}>{bass}</span>)}
        </span>
      </p>
      <div className="chord-shapes">
        {shape && (
          <button type="button" className="chord-hear" onClick={() => onHear(strumNotes(shape, capo))}>
            <ChordDiagram key={i} shape={shape} root={root} capo={capo} leftHanded={leftHanded} />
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
    </>
  )
}
