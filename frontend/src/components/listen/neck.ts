/** neck.ts — where the strings and frets sit in the fretboard drawing, shared by everything drawn on it */
export const TUNING = ['E', 'A', 'D', 'G', 'B', 'E']

// flipped, since the high E is drawn on top
export const rowY = (stringNum: number) => 20 + (5 - stringNum) * 24

export const SHOWN = 12 // how many frets fit on screen
export const NUT_X = 45
export const FRET_W = (600 - NUT_X - 10) / SHOWN
export const fretX = (i: number) => NUT_X + i * FRET_W
