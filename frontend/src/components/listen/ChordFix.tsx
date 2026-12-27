/** ChordFix.tsx — opens under a chord of the song that was heard wrong: pick what it could have been, type the right one, or take it out */
import type { Ref } from 'react'

import type { HistoryItem, KeyInfo, Simplified } from '../../types'
import { ChordInput } from './ChordInput'
import { chordMood } from './dialLayout'

interface Props {
  panel: Ref<HTMLDivElement>
  chord: HistoryItem
  keyInfo: KeyInfo | null
  onSwap: (guess: HistoryItem) => void
  onType: (text: string) => Promise<Simplified[]> // throws when a chord can't be read
  onRemove: () => void
}

export function ChordFix({ panel, chord: { name, guesses = [] }, keyInfo, onSwap, onType, onRemove }: Props) {
  return (
    <div className="chord-fix" ref={panel} role="group" aria-label={`Fix ${name}`}>
      <p>Not what you played?</p>
      {guesses.length > 0 && (
        <div className="chord-guesses">
          {guesses.map((guess) => (
            <button key={guess.name} type="button" className={`mood-${(keyInfo && chordMood(guess, keyInfo)) ?? 'borrowed'}`} onClick={() => onSwap(guess)}>{guess.name}</button>
          ))}
        </div>
      )}
      <ChordInput onAdd={onType} placeholder="Type it" label={`Type the right chord for ${name}`} action="Swap" />
      <button type="button" className="chord-fix-remove" onClick={onRemove}>Remove</button>
    </div>
  )
}
