/** ProgressionsPanel.tsx — what you've played, as plain I-VII numerals with the chord name underneath */

import type { Numbered } from '../../types'
import { Panel, Pending } from '../shared/Panel'

export function ProgressionPanel({ progression, pending }: { progression: Numbered[]; pending: boolean }) {
  const recent = progression.slice(-4)
  const hasNumerals = recent.some((p) => p.simple)
  return (
    <Panel title="Progression" area="prog">
      {!recent.length ? (
        <p className="empty">Builds as you change chords</p>
      ) : pending && !hasNumerals ? <Pending fn="simple_numeral" /> : (
        <ol className="numerals">
          {recent.map((p, i) => p.simple
            ? <li key={i}>{p.simple}<span className="n-name">{p.name}</span></li>
            // outside the key: no numeral, just the chord
            : <li key={i} className="outside">{p.name}</li>)}
        </ol>
      )}
    </Panel>
  )
}
