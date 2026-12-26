/** neck.ts — where the strings and frets sit in the fretboard drawing, shared by everything drawn on it */
export const STRINGS = [0, 1, 2, 3, 4, 5] // 0 is the low E

// flipped, since the high E is drawn on top
export const rowY = (stringNum: number, gap = 24) => 80 + (2.5 - stringNum) * gap
export const NECK_TOP = 4
export const NECK_H = 152

export const SHOWN = 12 // how many frets fit on screen
export const NUT_X = 45
export const FRET_W = 58.86
export const fretX = (i: number) => NUT_X + i * FRET_W

// the picture, as wide as the window; the guitar's body reaches out of it above and below
export const VIEW = { x: -82, y: -42, width: 840, height: 272 }
export const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`
export const EDGE_X = VIEW.x + VIEW.width

export const BRIDGE_X = 184 // where the electric's strings end, measured from its last fret

// parts copied from the approved design keep its numbers: nut at x = 222, strings from y = 316 to 526
export const DESIGN_TO_NECK = 'translate(-81.86 -160.57) scale(.5714)'

interface NeckLook {
  gap: number // between two strings
  top: number
  height: number
  viewBox: string
  // how much bigger than usual these are drawn
  dots: number
  openDots: number
  strings: number
}
export const FULL: NeckLook = { gap: 24, top: NECK_TOP, height: NECK_H, viewBox: VIEW_BOX, dots: 1, openDots: 1, strings: 1 }
// the simplified look: only the fretboard, with more room between the strings
export const PLAIN: NeckLook = { gap: 33.8, top: -6, height: 172, viewBox: '-20 -29 790 219', dots: 1, openDots: 1, strings: 1 }
// on a phone the neck has a page to itself: strings far enough apart for a finger, and the notes to match
export const PHONE: NeckLook = { gap: 56, top: -84, height: 328, viewBox: '-26 -222 786 604', dots: 1.95, openDots: 1.55, strings: 1.8 }
export const PHONE_PLAIN: NeckLook = { ...PHONE, viewBox: '-26 -100 786 370' }
