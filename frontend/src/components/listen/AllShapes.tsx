/** AllShapes.tsx — the chord playing now, or the one picked in the song, with every way to finger it at once. Takes the star chart's place */
import type { CSSProperties } from 'react'

import { slashBass } from '../../session/chordShape'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { useTuning } from '../../session/tunings'
import type { NameFix } from '../../session/useNameFix'
import { useShapes } from '../../session/useShapes'
import type { HistoryItem, KeyInfo } from '../../types'
import { chordMood } from './dialLayout'
import { FixName } from './ChordName'
import { HearShape } from './HearShape'

interface Props {
  chord: Pick<HistoryItem, 'name' | 'root' | 'suffix'>
  keyInfo: KeyInfo | null // the chord's color says what it is to the key
  capo: number
  frets: number
  leftHanded: boolean
  fix?: NameFix
  onHear: (notes: WalkNote[]) => void
}

/** Give it a key made of the chord, the capo and the tuning, like useShapes asks. */
export function AllShapes({ chord, keyInfo, capo, frets, leftHanded, fix, onHear }: Props) {
  const { name, root, suffix } = chord
  const { strings } = useTuning()
  const shapes = useShapes(root, suffix, capo, frets)
  const mood = (keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'

  return (
    <section className={`now-chord all-shapes mood-${mood}`} aria-label={`Ways to play ${name}`}>
      <p className="chord-name" style={{ '--letters': name.length } as CSSProperties}>{fix ? <FixName name={name} fix={fix} /> : name}</p>
      <div className="all-shapes-list">
        {shapes.map((shape, i) => {
          const bass = slashBass(name, root, strumNotes(shape, strings, capo)[0].midi % 12)
          return <HearShape key={i} shape={shape} root={root} capo={capo} leftHanded={leftHanded} bass={bass ? name + bass : undefined} onHear={onHear} />
        })}
      </div>
    </section>
  )
}
