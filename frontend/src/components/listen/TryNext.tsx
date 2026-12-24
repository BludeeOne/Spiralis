/** TryNext.tsx — chords that could come next, from the key or a picked style, with ways to finger each.
    Click a chord to add it, or a fingering to hear it */

import type { RefObject } from 'react'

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
  styleButton: RefObject<HTMLButtonElement>
  stylesOpen: boolean
  onStyles: () => void // opens or closes the style panel
  onAdd: (name: string) => void
}

export function TryNext({ suggestions, keyInfo, style, styleButton, stylesOpen, onStyles, onAdd, ...neck }: Props) {
  return (
    <section className="try-next" aria-label="Try next">
      <div className="try-title">
        <h2>Try next</h2>
        <button type="button" className="style-picker" ref={styleButton} aria-expanded={stylesOpen} aria-controls="style-panel" onClick={onStyles}>
          {STYLES.find(([name]) => name === style)?.[1] ?? 'Any style'}
        </button>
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
