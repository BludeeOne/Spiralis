/** chordStrum.ts — the notes to play for a chord on the instrument in hand: its first fingering, or both hands on a piano */
import { getKeyShapes, getShapes } from '../api'
import type { PitchClass } from '../types'
import { fitsNeck } from './chordShape'
import { chordNotes } from './keyNotes'
import { strumNotes, type WalkNote } from './scaleWalk'
import type { Tuning } from './tunings'

export interface Hands {
  piano: boolean // keys instead of a guitar's neck
  tuning: Tuning
  capo: number
  frets: number // how many the guitar has
}

interface Chord {
  root: PitchClass
  suffix: string
}

/** Empty when no fingering fits above the capo. */
async function getStrum({ root, suffix }: Chord, { piano, tuning, capo, frets }: Hands): Promise<WalkNote[]> {
  if (piano) {
    const shapes = await getKeyShapes(root, suffix)
    return chordNotes(shapes[shapes.length - 1])
  }
  const shape = (await getShapes((root - capo + 24) % 12, suffix, tuning.name)).find((each) => fitsNeck(each, frets - capo))
  return shape ? strumNotes(shape, tuning.strings, capo) : []
}

/** Asks for each chord once, however often it comes back. */
export function strumFinder(hands: Hands): (chord: Chord) => Promise<WalkNote[]> {
  const strums = new Map<string, Promise<WalkNote[]>>()
  return (chord) => {
    const id = `${chord.root} ${chord.suffix}`
    const notes = strums.get(id) ?? getStrum(chord, hands)
    strums.set(id, notes)
    return notes
  }
}
