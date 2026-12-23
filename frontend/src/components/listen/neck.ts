/** neck.ts — where the strings sit in the fretboard drawing, shared with the guitar bodies */
export const TUNING = ['E', 'A', 'D', 'G', 'B', 'E']

// flipped, since the high E is drawn on top
export const rowY = (stringNum: number) => 20 + (5 - stringNum) * 24
