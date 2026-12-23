/** SuggestedPanel.tsx — next-chord suggestions from progressions.py, click one to add it */

import type { Numbered } from '../../types'
import { Panel, Pending } from '../shared/Panel'

interface Props {
  suggestions: Numbered[]
  pending: boolean
  onAdd: (name: string) => void
}

export function SuggestedPanel({ suggestions, pending, onAdd }: Props) {
  return (
    <Panel title="Try next" area="suggest">
      {suggestions.length ? (
        <ul className="suggestions">
          {suggestions.map((s) => (
            <li key={s.name}>
              <button aria-label={`Add ${s.name}`} onClick={() => onAdd(s.name)}>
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
