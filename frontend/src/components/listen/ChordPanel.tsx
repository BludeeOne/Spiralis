/** ChordPanel.tsx — the chord currently sounding, or the one picked in the song, and how to finger it */
import { slashBass } from '../../session/chordShape'
import { chordTones } from '../../session/chordTones'
import type { WalkNote } from '../../session/scaleWalk'
import { lowestKey, useKeyShapes } from '../../session/useKeyShapes'
import type { NameFix } from '../../session/useNameFix'
import { useTuning } from '../../session/tunings'
import { usePhone } from '../../session/usePhone'
import type { ChordInfo, HistoryItem, KeyInfo } from '../../types'
import { Pending } from '../shared/Pending'
import { ChordKeys } from './ChordKeys'
import { ChordName } from './ChordName'
import { ChordShapes } from './ChordShapes'
import { chordMood } from './dialLayout'

interface Props {
  live: ChordInfo | null
  notes: string[]
  keyInfo: KeyInfo | null // the chord's color says what it is to the key
  selected: HistoryItem | null
  listening: boolean
  stars: boolean // there are some to tap
  pending: boolean
  piano: boolean // keys instead of a guitar's neck
  capo: number
  frets: number
  leftHanded: boolean
  fix?: NameFix // the phone's way to a chord heard wrong
  onHear: (notes: WalkNote[]) => void
}

export function ChordPanel({ live, notes, keyInfo, selected, listening, stars, pending, piano, capo, frets, leftHanded, fix, onHear }: Props) {
  const { name: tuning } = useTuning()
  const phone = usePhone() // typing is in the settings there, and the notes say what they are to the chord
  const chord = selected ?? live
  const tones = phone && chord ? chordTones(chord) : undefined
  const title = selected ? 'From your song' : 'Playing now'
  const mood = chord && keyInfo && (chordMood(chord, keyInfo) ?? 'borrowed')

  return (
    <section className={`now-chord ${mood ? `mood-${mood}` : ''}`} aria-label={title}>
      <h2>{title}</h2>
      {chord ? (
        <>
          {piano
            ? <PianoChord key={`${chord.root}${chord.suffix}`} chord={chord} onHear={onHear} />
            : <ChordShapes key={`${chord.root}${chord.suffix} ${capo} ${tuning}`} name={chord.name} root={chord.root} suffix={chord.suffix} capo={capo} frets={frets} leftHanded={leftHanded} tones={tones} fix={fix} onHear={onHear} />}
          {tones ? (
            <ul className="now-tones" aria-label="Notes">
              {tones.map(({ note, role, color }) => <li key={role} style={{ color }}><b>{note}</b> <small>{role}</small></li>)}
            </ul>
          ) : piano && !selected && notes.length > 0 && <div className="now-notes"><h3>Notes</h3><p>{notes.join(' ')}</p></div>}
        </>
      ) : pending && notes.length ? (
        <Pending fn="identify_chord" />
      ) : notes.length ? (
        //fewer than 3 notes (single note, power chord) or no chord match:
        //show what was heard instead of falling back to "Listening…"
        <p className="chord-name notes-only" key={notes.join()}>{notes.join(' ')}</p>
      ) : (
        <p className="empty">{listening ? 'Listening…' : `Start listening and strum, or ${!phone ? 'type a chord' : stars ? 'tap a star' : 'type a chord in the settings'}`}</p>
      )}
    </section>
  )
}

function PianoChord({ chord: { name, root, suffix }, onHear }: { chord: ChordInfo | HistoryItem; onHear: (notes: WalkNote[]) => void }) {
  const { shapes, at, setAt } = useKeyShapes(root, suffix)
  return (
    <>
      <ChordName name={name} basses={shapes.map((shape) => slashBass(name, root, lowestKey(shape) % 12))} at={at} />
      <ChordKeys shapes={shapes} at={at} onAt={setAt} root={root} name={name} onHear={onHear} />
    </>
  )
}
