/** BookChord.tsx — one chord of the chord book: its name, a + for your song, and every way to play it side by side */
import { slashBass } from '../../session/chordShape'
import type { BookChord as Chord } from '../../session/chordBook'
import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { useTuning } from '../../session/tunings'
import { HearShape } from '../listen/HearShape'
import { AddToSong } from './AddToSong'
import { HearKeys } from './HearKeys'

interface Props {
  chord: Chord
  piano: boolean
  capo: number
  leftHanded: boolean
  onHear: (notes: WalkNote[]) => void
}

export function BookChord({ chord, piano, ...neck }: Props) {
  const { name, kind, root, shapes, keys, mood } = chord
  const { strings } = useTuning()

  return (
    <li className={`book-chord${mood ? ` mood-${mood}` : ''}`}>
      <div>
        <h3>{name}</h3>
        <p>{kind}</p>
        <AddToSong chord={chord} />
      </div>
      <div className="book-shapes">
        {piano ? keys.map((shape, i) => <HearKeys key={i} shape={shape} root={root} onHear={neck.onHear} />) : shapes.map((shape, i) => {
          const bass = slashBass(name, root, strumNotes(shape, strings, neck.capo)[0].midi % 12)
          return <HearShape key={i} shape={shape} root={root} bass={bass && name + bass} {...neck} />
        })}
      </div>
    </li>
  )
}
