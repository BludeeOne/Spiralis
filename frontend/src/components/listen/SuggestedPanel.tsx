/** SuggestedPanel.tsx — next-chord suggestions from progressions.py. Point at one to see its fingerings, click to add it */

import type { Suggestion } from '../../types'
import { Panel, Pending } from '../shared/Panel'

interface Props {
  suggestions: Suggestion[]
  pending: boolean
  onAdd: (name: string) => void
  onPreview: (chord: Suggestion | null) => void
}

export function SuggestedPanel({ suggestions, pending, onAdd, onPreview }: Props) {
  return (
    <Panel title="Try next" area="suggest">
      {suggestions.length ? (
        <ul className="suggestions">
          {/* keyed by row: after a click the next list lands under a pointer that hasn't moved, which
              isn't pointing at anything yet, so the chord just added stays on screen */}
          {suggestions.map((s, row) => (
            <li key={row}>
              {/* a tap only adds: a preview could move the row out from under the finger */}
              <button aria-label={`Add ${s.name}`} onClick={() => onAdd(s.name)}
                onPointerEnter={(e) => { if (e.pointerType !== 'touch') onPreview(s) }}
                onPointerLeave={() => onPreview(null)}
                onFocus={(e) => { if (e.target.matches(':focus-visible')) onPreview(s) }}
                onBlur={() => onPreview(null)}>
                <span className="s-name">{s.name}</span>
                <span className="s-num">{s.simple}</span>
                <span className="s-add" aria-hidden="true">+</span>
              </button>
            </li>
          ))}
        </ul>
      ) : pending ? <Pending fn="suggest_next" /> : <p className="empty">Suggestions follow the key</p>}
    </Panel>
  )
}
