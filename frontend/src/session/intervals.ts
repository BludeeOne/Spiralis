/** intervals.ts — the intervals the fretboard can highlight, counted from the key's root */
import type { PitchClass, ScaleResponse } from '../types'

export type Interval = '3rd' | '5th' | '7th' | '9th'

// flat and natural are semitones above the root
export const INTERVALS: { name: Interval; flat: number; natural: number; color: string }[] = [
  { name: '3rd', flat: 3, natural: 4, color: 'var(--third)' },
  { name: '5th', flat: 6, natural: 7, color: 'var(--fifth)' },
  { name: '7th', flat: 10, natural: 11, color: 'var(--seventh)' },
  { name: '9th', flat: 1, natural: 2, color: 'var(--ninth)' },
]

export interface ScaleInterval {
  name: Interval
  color: string
  pc: PitchClass
  label: string // what the dot says, "3" or "♭3"
}

/** the intervals this scale has; the pentatonics leave some out */
export function intervalsIn({ root, pcs }: ScaleResponse): ScaleInterval[] {
  return INTERVALS.flatMap(({ name, flat, natural, color }) => {
    // natural first: Lydian also has the note a flat 5th would be, but as its raised 4th
    const semitones = [natural, flat].find((s) => pcs.includes((root + s) % 12))
    if (semitones === undefined) return []
    const label = (semitones === flat ? '♭' : '') + parseInt(name)
    return [{ name, color, pc: (root + semitones) % 12, label }]
  })
}
