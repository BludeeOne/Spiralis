/** chordTones.ts — what each note of a chord is to its root, in the colors the fretboard highlights them with */
import type { HistoryItem, PitchClass } from '../types'
import { chordNote } from './chordShape.ts'

export interface ChordTone {
  pc: PitchClass
  note: string // "Eb"
  role: string // "3rd"
  label: string // what a lit dot or key says, "♭3"
  color: string
}

// by semitones above the root
const ROLES = ['root', '9th', '9th', '3rd', '3rd', '4th', '5th', '5th', '5th', '6th', '7th', '7th']
const LABELS = ['R', '♭9', '9', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7']
const COLORS: Record<string, string> = {
  root: 'var(--gold)', '3rd': 'var(--third)', '5th': 'var(--fifth)', '7th': 'var(--seventh)', '9th': 'var(--ninth)', '2nd': 'var(--ninth)',
  '4th': 'var(--fourth)', '6th': 'var(--fourth)',
}

/** The chord's notes, from the root up. */
export function chordTones({ name, root, suffix, pcs }: HistoryItem): ChordTone[] {
  const above = (pc: PitchClass) => (pc - root + 12) % 12
  return [...pcs].sort((a, b) => above(a) - above(b)).map((pc) => {
    const [role, label] = suffix === 'sus2' && above(pc) === 2 ? ['2nd', '2']
      : suffix === 'dim7' && above(pc) === 9 ? ['7th', '♭♭7']
      : [ROLES[above(pc)], LABELS[above(pc)]]
    return { pc, note: chordNote(name, root, pc), role, label, color: COLORS[role] }
  })
}
