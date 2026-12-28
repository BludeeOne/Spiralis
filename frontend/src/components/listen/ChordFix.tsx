/** ChordFix.tsx — opens under a chord of the song that was heard wrong: pick what it could have been, type the right one, or take it out */
import { useRef, type RefObject } from 'react'

import { useDismiss } from '../../session/useDismiss'
import type { HistoryItem, KeyInfo, Simplified } from '../../types'
import { ChordInput } from './ChordInput'
import { chordMood } from './dialLayout'

interface Props {
  panel?: RefObject<HTMLDivElement> // for a parent that moves it around
  opener: RefObject<HTMLElement | null> // a press on it doesn't count as one outside
  chord: HistoryItem
  keyInfo: KeyInfo | null
  onSwap: (guess: HistoryItem) => void
  onReplace: (text: string) => Promise<Simplified[]> // throws when a chord can't be read
  onRemove: () => void
  onClose: () => void
}

export function ChordFix({ panel, opener, chord: { name, guesses = [] }, keyInfo, onSwap, onReplace, onRemove, onClose }: Props) {
  const own = useRef<HTMLDivElement>(null)
  const box = panel ?? own
  useDismiss(true, onClose, box, opener)

  const replace = async (text: string) => {
    const simplified = await onReplace(text)
    if (!simplified.length) onClose() // or it stays, to say what the chord is read as
    return simplified
  }

  return (
    <div className="chord-fix" ref={box} role="group" aria-label={`Fix ${name}`}>
      <p>Not what you played?</p>
      {guesses.length > 0 && (
        <div className="chord-guesses">
          {guesses.map((guess) => (
            <button key={guess.name} type="button" className={`mood-${(keyInfo && chordMood(guess, keyInfo)) ?? 'borrowed'}`} onClick={() => { onClose(); onSwap(guess) }}>{guess.name}</button>
          ))}
        </div>
      )}
      <ChordInput onAdd={replace} placeholder="Type it" label={`Type the right chord for ${name}`} action="Swap" />
      <button type="button" className="chord-fix-remove" onClick={() => { onClose(); onRemove() }}>Remove</button>
    </div>
  )
}
