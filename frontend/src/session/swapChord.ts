/** swapChord.ts — a chord that was heard wrong makes way for one of its guesses */
import type { HistoryItem } from '../types'

/** The song with the chord at `i` swapped. The old one becomes the first guess, so a slip is one press to undo. */
export function swapChord(song: HistoryItem[], i: number, guess: HistoryItem): HistoryItem[] {
  if (!song[i]) return song
  const { guesses = [], ...old } = song[i]
  const others = guesses.filter(({ root, suffix }) => root !== guess.root || suffix !== guess.suffix)
  return song.map((chord, j) => (j === i ? { ...guess, guesses: [old, ...others] } : chord))
}
