/** ChordShapes.tsx — a chord's name and the ways to finger it, one at a time, with arrows to the others. Click one to hear it */
import { useState } from 'react'

import { slashBass, stringNotes } from '../../session/chordShape'
import type { ChordTone } from '../../session/chordTones'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { useTuning } from '../../session/tunings'
import type { NameFix } from '../../session/useNameFix'
import { useShapes } from '../../session/useShapes'
import type { PitchClass } from '../../types'
import { ChordName } from './ChordName'
import { HearShape } from './HearShape'

interface Props {
  name: string
  root: PitchClass
  suffix: string
  capo: number
  frets: number // how many the guitar has
  leftHanded: boolean
  tones?: ChordTone[] // colors the dots, and says the notes in place of the strings'
  fix?: NameFix
  onHear: (notes: WalkNote[]) => void
}

/** Give it a key made of the chord, the capo and the tuning, so that a new chord starts at its first shape. */
export function ChordShapes({ name, root, suffix, capo, frets, leftHanded, tones, fix, onHear }: Props) {
  const { strings } = useTuning()
  const fitting = useShapes(root, suffix, capo, frets)
  const [at, setAt] = useState(0)

  const several = fitting.length > 1
  const i = Math.min(at, fitting.length - 1) // a shorter neck can leave out the one on screen
  const shape = fitting[i]
  const basses = fitting.map((each) => slashBass(name, root, strumNotes(each, strings, capo)[0].midi % 12))

  // the empty box keeps the chord's name in place while the shapes load
  return (
    <>
      <ChordName name={name} basses={basses} at={i} fix={fix} />
      {!tones && shape && (
        <div className="now-notes">
          <h3>Notes</h3>
          <ol dir={leftHanded ? 'rtl' : undefined} aria-label="Notes from the lowest string">
            {stringNotes(shape, strings, capo, name, root).map((note, string) => (
              <li key={string}>{note ?? <span role="img" aria-label="not played">×</span>}</li>
            ))}
          </ol>
        </div>
      )}
      <div className="chord-shapes">
        {shape && (
          <HearShape key={i} shape={shape} root={root} capo={capo} leftHanded={leftHanded} tones={tones} onHear={onHear} />
        )}
        {several && (
          <>
            <button type="button" className="shape-arrow" onClick={() => setAt(i - 1)} disabled={i === 0} aria-label="Previous fingering">←</button>
            <button type="button" className="shape-arrow next" onClick={() => setAt(i + 1)} disabled={i === fitting.length - 1} aria-label="Next fingering">→</button>
          </>
        )}
      </div>
    </>
  )
}
