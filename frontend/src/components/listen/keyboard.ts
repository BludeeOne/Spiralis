/** keyboard.ts — where the 88 keys of a piano sit, and which part of it is on screen */

export const KEY_W = 61
export const KEY_H = 292
export const BLACK_W = 38
export const BLACK_H = 184

export const SHOWN = 22 // white keys on screen, three octaves and a C
const OCTAVE = 7 // white keys in one
const LETTERS: Record<number, string> = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' }

// from the lowest A to the highest C
const midis = Array.from({ length: 88 }, (_, i) => 21 + i)

/** The white keys from left to right. */
export const whites = midis.filter((midi) => midi % 12 in LETTERS)
  .map((midi, i) => ({ midi, letter: LETTERS[midi % 12], x: i * KEY_W }))

// the outer black keys of each group sit a little apart, like on a real piano
const LEAN: Record<number, number> = { 1: -4, 3: 4, 6: -5, 8: 0, 10: 5 }

/** The black keys, each over the gap after the white key below it. */
export const blacks = whites.slice(0, -1).filter(({ midi }) => (midi + 1) % 12 in LEAN)
  .map(({ midi, x }) => ({ midi: midi + 1, x: x + KEY_W - BLACK_W / 2 + LEAN[(midi + 1) % 12] }))

export const START = whites.findIndex(({ midi }) => midi === 48) // the C an octave below middle C
export const LAST_START = whites.length - SHOWN

/** The first white key on screen, kept on the piano. It can be a fraction while the keys slide. */
export const clampStart = (start: number) => Math.min(Math.max(start, 0), LAST_START)

/** An octave to the left (-1) or right (1), landing on a whole key. */
export const octaveFrom = (start: number, way: -1 | 1) => clampStart(Math.round(start) + way * OCTAVE)

/** "C3 to C6", the keys on screen. */
export function shownRange(start: number): string {
  const name = ({ midi, letter }: (typeof whites)[number]) => letter + (Math.floor(midi / 12) - 1)
  const first = Math.round(clampStart(start))
  return `${name(whites[first])} to ${name(whites[first + SHOWN - 1])}`
}
