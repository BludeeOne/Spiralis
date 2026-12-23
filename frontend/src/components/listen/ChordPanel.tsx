/** ChordPanel.tsx — the chord currently sounding */

import type { ChordInfo, HistoryItem } from '../../types'
import { Panel, Pending } from '../shared/Panel'

interface Props {
  live: ChordInfo | null
  notes: string[]
  selected: HistoryItem | null
  listening: boolean
  pending: boolean
}

export function ChordPanel({ live, notes, selected, listening, pending }: Props) {
  const name = selected?.name ?? live?.name
  return (
    <Panel title={selected ? 'Chord from history' : 'Note / chord'} area="chord" className="chord-panel">
      {name ? (
        <p className="chord-name" key={name}>{name}</p>
      ) : pending && notes.length ? (
        <Pending fn="identify_chord" />
      ) : notes.length ? (
        //fewer than 3 notes (single note, power chord) or no chord match:
        //show what was heard instead of falling back to "Listening…"
        <p className="chord-name notes-only" key={notes.join()}>{notes.join(' ')}</p>
      ) : (
        <p className="empty">{listening ? 'Listening…' : 'Press play and strum, or type a chord'}</p>
      )}
      {!selected && name && notes.length > 0 && <p className="notes">{notes.join('  ')}</p>}
    </Panel>
  )
}
