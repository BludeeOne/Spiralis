/** intervals.ts — the notes the fretboard and the piano can highlight: the key's root, and intervals counted from it */
import type { PitchClass, ScaleResponse } from '../types'
import type { ChordTone } from './chordTones.ts'

export type Interval = '3rd' | '5th' | '7th' | '9th'
export type Highlight = 'Root' | Interval

export const ROOT = { name: 'Root', color: 'var(--gold)' } as const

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

// what a piano key shows
export interface KeyFace {
  off: boolean // not in the scale, so it is gray
  color: string | null // null keeps the key white or black
  label: string | null // "3" or "♭3"
}

interface Look {
  scale: ScaleResponse | null // null before there is a key
  keyPcs: PitchClass[] // the key's own notes, the rest of the scale is borrowed
  open: boolean // no scale is picked: every key counts, and highlights follow the key
  showBorrowed: boolean
  highlights: Highlight[]
  tones?: ChordTone[] // the chord the song is on: its notes are lit instead of the highlights
}

const PLAIN: KeyFace = { off: false, color: null, label: null }

export function keyFace(pc: PitchClass, { scale, keyPcs, open, showBorrowed, highlights, tones }: Look): KeyFace {
  const tone = tones?.find((t) => t.pc === pc)
  if (tone) return { off: false, color: tone.color, label: tone.label }
  if (!scale) return PLAIN

  const inScale = scale.pcs.includes(pc)
  const borrowed = inScale && !open && !keyPcs.includes(pc)
  if (!open && (!inScale || (borrowed && !showBorrowed))) return { ...PLAIN, off: true }
  if (tones) return PLAIN

  if (pc === scale.root) return { ...PLAIN, color: highlights.includes(ROOT.name) ? ROOT.color : null }
  const lit = intervalsIn(scale).find((i) => i.pc === pc && highlights.includes(i.name))
  if (lit) return { off: false, color: lit.color, label: lit.label }
  return borrowed ? { ...PLAIN, color: 'var(--coral)' } : PLAIN
}
