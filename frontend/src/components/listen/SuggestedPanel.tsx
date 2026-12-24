/** SuggestedPanel.tsx — next-chord suggestions, from the key or a picked style. Point at one to see its fingerings, click to add it */

import { STYLES, type Style } from '../../session/styles'
import type { Suggestion } from '../../types'
import { Panel, Pending } from '../shared/Panel'

interface Props {
  suggestions: Suggestion[]
  pending: boolean
  style: Style | null // null is any style
  onStyle: (style: Style | null) => void
  onAdd: (name: string) => void
  onPreview: (chord: Suggestion | null) => void
}

export function SuggestedPanel({ suggestions, pending, style, onStyle, onAdd, onPreview }: Props) {
  return (
    <Panel title="Try next" area="suggest">
      <select className="style-picker" aria-label="Style" value={style ?? ''}
        onChange={(e) => onStyle((e.target.value || null) as Style | null)}>
        <option value="">Any style</option>
        {STYLES.map(([name, label]) => <option key={name} value={name}>{label}</option>)}
      </select>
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
