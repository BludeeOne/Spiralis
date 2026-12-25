/** TryNext.tsx — chords that could come next, from the key or a picked style, with ways to finger each.
    Click a chord to add it, or a fingering to hear it */

import { useState, type RefObject } from 'react'

import { slashBass } from '../../session/chordShape'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { STYLES, type Style } from '../../session/styles'
import { useKeyShapes } from '../../session/useKeyShapes'
import { usePhone } from '../../session/usePhone'
import { useShapes } from '../../session/useShapes'
import type { ChordShape, KeyInfo, Suggestion } from '../../types'
import { ChordDiagram } from './ChordDiagram'
import { ChordKeys } from './ChordKeys'
import { chordMood } from './dialLayout'

const SHAPES_EACH = [0, 4, 3, 2] // by how many chords share the row

interface Neck {
  capo: number
  frets: number // how many the guitar has
  leftHanded: boolean
  onHear: (notes: WalkNote[]) => void
}

interface Props extends Neck {
  piano: boolean // keys instead of a guitar's neck
  suggestions: Suggestion[]
  keyInfo: KeyInfo | null
  style: Style | null // null is any style
  styleButton: RefObject<HTMLButtonElement>
  stylesOpen: boolean
  onStyles: () => void // opens or closes the style panel
  onAdd: (name: string) => void
}

export function TryNext({ suggestions, keyInfo, style, styleButton, stylesOpen, onStyles, onAdd, piano, ...neck }: Props) {
  const phone = usePhone()

  return (
    <section className="try-next" aria-label="Try next">
      <div className="try-title">
        <h2>Try next</h2>
        <button type="button" className="style-picker" ref={styleButton} aria-expanded={stylesOpen} aria-controls="style-panel" onClick={onStyles}>
          {STYLES.find(([name]) => name === style)?.[1] ?? 'Any style'}
        </button>
      </div>
      {suggestions.length ? (
        <ul className={piano ? 'try-chords on-piano' : 'try-chords'}>
          {suggestions.map((chord) => (
            <li key={`${chord.name} ${neck.capo}`} className={`mood-${(keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'}`}>
              <button type="button" className="try-add" aria-label={`Add ${chord.name}`} onClick={() => onAdd(chord.name)}>{chord.name}</button>
              {piano ? <TryKeys chord={chord} onHear={neck.onHear} /> : phone ? <TryTurn chord={chord} {...neck} /> : <TryShapes chord={chord} count={SHAPES_EACH[suggestions.length] ?? 2} {...neck} />}
            </li>
          ))}
        </ul>
      ) : <p className="empty">{keyInfo ? 'Play a chord to see what could come next' : 'Suggestions follow the key'}</p>}
    </section>
  )
}

function TryShapes({ chord, count, capo, frets, leftHanded, onHear }: Neck & { chord: Suggestion; count: number }) {
  return useShapes(chord.root, chord.suffix, capo, frets).slice(0, count).map((shape, i) => {
    const bass = bassOf(chord, shape, capo)
    return (
      <button key={i} type="button" className="try-shape" title="Hear it" onClick={() => onHear(strumNotes(shape, capo))}>
        <ChordDiagram shape={shape} root={chord.root} capo={capo} leftHanded={leftHanded} />
        {bass && <span>{chord.name + bass}</span>}
      </button>
    )
  })
}

function TryKeys({ chord: { name, root, suffix }, onHear }: Pick<Neck, 'onHear'> & { chord: Suggestion }) {
  const { shapes, at, setAt } = useKeyShapes(root, suffix)
  return <ChordKeys shapes={shapes} at={at} onAt={setAt} root={root} name={name} onHear={onHear} />
}

/** On a phone: one fingering, with arrows to the others. */
function TryTurn({ chord, capo, frets, leftHanded, onHear }: Neck & { chord: Suggestion }) {
  const shapes = useShapes(chord.root, chord.suffix, capo, frets)
  const [at, setAt] = useState(0)

  const i = Math.min(at, shapes.length - 1) // a shorter neck can leave out the one on screen
  const shape = shapes[i]
  if (!shape) return null
  const bass = bassOf(chord, shape, capo)

  return (
    <>
      <button type="button" className="try-shape" title="Hear it" onClick={() => onHear(strumNotes(shape, capo))}>
        <ChordDiagram key={i} shape={shape} root={chord.root} capo={capo} leftHanded={leftHanded} />
      </button>
      <div className="try-turn">
        <button type="button" onClick={() => setAt(i - 1)} disabled={i === 0} aria-label={`Previous ${chord.name} fingering`}>←</button>
        <span aria-live="polite">{bass ? chord.name + bass : `${i + 1} of ${shapes.length}`}</span>
        <button type="button" onClick={() => setAt(i + 1)} disabled={i === shapes.length - 1} aria-label={`Next ${chord.name} fingering`}>→</button>
      </div>
    </>
  )
}

/** With another note at the bottom it's no longer the plain chord: /E for a C with a low E. */
const bassOf = (chord: Suggestion, shape: ChordShape, capo: number) =>
  slashBass(chord.name, chord.root, strumNotes(shape, capo)[0].midi % 12)
