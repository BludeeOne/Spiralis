/** ChordPanel.tsx — the chord currently sounding, and how to finger it */
import type { CSSProperties } from 'react'

import type { ChordInfo, HistoryItem } from '../../types'
import { Panel, Pending } from '../shared/Panel'
import { ChordShapes } from './ChordShapes'

interface Props {
  live: ChordInfo | null
  notes: string[]
  selected: HistoryItem | null
  listening: boolean
  pending: boolean
  capo: number
  frets: number
}

export function ChordPanel({ live, notes, selected, listening, pending, capo, frets }: Props) {
  const chord = selected ?? live
  return (
    <Panel title={selected ? 'Chord from history' : 'Note / chord'} area="chord" className="chord-panel">
      {chord ? (
        <div className="chord-now">
          <p className="chord-name" key={chord.name} style={{ '--letters': chord.name.length } as CSSProperties}>{chord.name}</p>
          <ChordShapes key={`${chord.root}${chord.suffix} ${capo}`} root={chord.root} suffix={chord.suffix} capo={capo} frets={frets} />
        </div>
      ) : pending && notes.length ? (
        <Pending fn="identify_chord" />
      ) : notes.length ? (
        //fewer than 3 notes (single note, power chord) or no chord match:
        //show what was heard instead of falling back to "Listening…"
        <p className="chord-name notes-only" key={notes.join()}>{notes.join(' ')}</p>
      ) : (
        <p className="empty">{listening ? 'Listening…' : 'Press play and strum, or type a chord'}</p>
      )}
      {!selected && chord && notes.length > 0 && <p className="notes">{notes.join('  ')}</p>}
    </Panel>
  )
}
