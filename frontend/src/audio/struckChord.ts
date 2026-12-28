/** struckChord.ts — tells a chord from a melody on a keyboard: a chord is three different notes pressed at once */
import type { KeyChange } from './midiKeys'

const TOGETHER_MS = 60 // fingers never land at the very same moment
const FEWEST = 3

/** The keys of a chord, for the backend to name. There is no sound to work out, so no chroma. */
export interface Pressed {
  chroma: null
  pcs: number[] // from the lowest key up, each note once
  bass: number
}

const notesOf = (midis: number[]) => [...new Set(midis.map((midi) => midi % 12))]

export function struckChord(onChord: (notes: Pressed) => void) {
  let struck: number[] = [] // the keys that went down together
  let timer: ReturnType<typeof setTimeout> | undefined

  return {
    /** Give it every change of the keys. */
    hear: ({ start, held }: KeyChange) => {
      if (!start) return
      // in a fast run the last key is up before the next goes down
      struck = [...struck.filter((midi) => held.includes(midi)), start.midi]

      clearTimeout(timer)
      timer = setTimeout(() => {
        const chord = notesOf(struck).length >= FEWEST
        struck = []
        if (!chord) return
        // a bass note held from before belongs to it
        const pcs = notesOf([...held].sort((a, b) => a - b))
        onChord({ chroma: null, pcs, bass: pcs[0] })
      }, TOGETHER_MS)
    },
    stop: () => clearTimeout(timer),
  }
}
