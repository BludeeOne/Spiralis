/** ChordPanel.tsx — the chord currently sounding, or the Try next one pointed at, and how to finger it */
import type { CSSProperties } from 'react'

import type { ChordInfo, HistoryItem, Suggestion } from '../../types'
import type { WalkNote } from '../../session/scaleWalk'
import { Panel, Pending } from '../shared/Panel'
import { ChordShapes } from './ChordShapes'

interface Props {
  live: ChordInfo | null
  notes: string[]
  selected: HistoryItem | null
  preview: Suggestion | null
  listening: boolean
  pending: boolean
  capo: number
  frets: number
  onHear: (notes: WalkNote[]) => void
}

export function ChordPanel({ live, notes, selected, preview, listening, pending, capo, frets, onHear }: Props) {
  const chord = preview ?? selected ?? live
  return (
    <Panel title={preview ? 'Try next' : selected ? 'Chord from history' : 'Note / chord'} area="chord" className="chord-panel">
      {chord ? (
        <div className="chord-now">
          <p className="chord-name" key={chord.name} style={{ '--letters': chord.name.length } as CSSProperties}>{chord.name}</p>
          <ChordShapes key={`${chord.root}${chord.suffix} ${capo}`} root={chord.root} suffix={chord.suffix} capo={capo} frets={frets} onHear={onHear} />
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
      {/* hidden, not gone, during a preview: the page below must not move */}
      {!selected && chord && notes.length > 0 && <p className="notes" style={{ visibility: preview ? 'hidden' : undefined }}>{notes.join('  ')}</p>}
    </Panel>
  )
}
