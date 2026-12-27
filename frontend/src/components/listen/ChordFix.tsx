/** ChordFix.tsx — opens under a chord of the song that was heard wrong: type the right one, or take it out */
import type { Ref } from 'react'

import type { Simplified } from '../../types'
import { ChordInput } from './ChordInput'

interface Props {
  panel: Ref<HTMLDivElement>
  name: string
  onType: (text: string) => Promise<Simplified[]> // throws when a chord can't be read
  onRemove: () => void
}

export function ChordFix({ panel, name, onType, onRemove }: Props) {
  return (
    <div className="chord-fix" ref={panel} role="group" aria-label={`Fix ${name}`}>
      <p>Not what you played?</p>
      <ChordInput onAdd={onType} placeholder="Type it" label={`Type the right chord for ${name}`} action="Swap" />
      <button type="button" className="chord-fix-remove" onClick={onRemove}>Remove</button>
    </div>
  )
}
