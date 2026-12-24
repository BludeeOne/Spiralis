/** TryNext.tsx — chords that could come next, from the key or a picked style, with ways to finger each.
    Click a chord to add it, or a fingering to hear it */

import { slashBass } from '../../session/chordShape'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { STYLES, type Style } from '../../session/styles'
import { useShapes } from '../../session/useShapes'
import type { KeyInfo, Suggestion } from '../../types'
import { ChordDiagram } from './ChordDiagram'
import { chordMood } from './dial'

const SHAPES_EACH = [0, 4, 3, 2] // by how many chords share the row

interface Neck {
  capo: number
  frets: number // how many the guitar has
  leftHanded: boolean
  onHear: (notes: WalkNote[]) => void
}

interface Props extends Neck {
  suggestions: Suggestion[]
  keyInfo: KeyInfo | null
  style: Style | null // null is any style
  onStyle: (style: Style | null) => void
  onAdd: (name: string) => void
}

export function TryNext({ suggestions, keyInfo, style, onStyle, onAdd, ...neck }: Props) {
  return (
    <section className="try-next" aria-label="Try next">
      <div className="try-title">
        <h2>Try next</h2>
        <select className="style-picker" aria-label="Style" value={style ?? ''}
          onChange={(e) => onStyle((e.target.value || null) as Style | null)}>
          <option value="">Any style</option>
          {STYLES.map(([name, label]) => <option key={name} value={name}>{label}</option>)}
        </select>
      </div>
      {suggestions.length ? (
        <ul className="try-chords">
          {suggestions.map((chord) => (
            <li key={`${chord.name} ${neck.capo}`} className={`mood-${(keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'}`}>
              <button type="button" className="try-add" aria-label={`Add ${chord.name}`} onClick={() => onAdd(chord.name)}>{chord.name}</button>
              <TryShapes chord={chord} count={SHAPES_EACH[suggestions.length] ?? 2} {...neck} />
            </li>
          ))}
        </ul>
      ) : <p className="empty">Suggestions follow the key</p>}
    </section>
  )
}

function TryShapes({ chord, count, capo, frets, leftHanded, onHear }: Neck & { chord: Suggestion; count: number }) {
  return useShapes(chord.root, chord.suffix, capo, frets).slice(0, count).map((shape, i) => {
    const notes = strumNotes(shape, capo)
    const bass = slashBass(chord.name, chord.root, notes[0].midi % 12)
    return (
      <button key={i} type="button" className="try-shape" title="Hear it" onClick={() => onHear(notes)}>
        <ChordDiagram shape={shape} root={chord.root} capo={capo} leftHanded={leftHanded} />
        {/* with another note at the bottom it's no longer the plain chord */}
        {bass && <span>{chord.name + bass}</span>}
      </button>
    )
  })
}
