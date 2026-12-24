/** neck.ts — where the strings and frets sit in the fretboard drawing, shared by everything drawn on it */
export const TUNING = ['E', 'A', 'D', 'G', 'B', 'E']

// flipped, since the high E is drawn on top
export const rowY = (stringNum: number) => 20 + (5 - stringNum) * 24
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
