/** chordShape.ts — what a chord diagram needs to know about a shape. Frets count from the capo */
import type { ChordShape } from '../types'

export const FRETS_SHOWN = 4 // how many frets a diagram has room for

const pressed = ({ frets }: ChordShape) => frets.filter((fret): fret is number => fret !== null && fret > 0)

/** the diagram's top fret: 1 when the shape fits next to the nut, or else its lowest fret */
export function topFret(shape: ChordShape): number {
  const frets = pressed(shape)
  return Math.max(...frets) <= FRETS_SHOWN ? 1 : Math.min(...frets)
}

/** a high capo can leave too little neck for the shape */
export const fitsNeck = (shape: ChordShape, room: number) => Math.max(...pressed(shape)) <= room

export interface Barre {
  fret: number
  from: number // strings, 0 is the low E
  to: number
}

/** the strings held down together by one finger */
export const barres = ({ frets, fingers }: ChordShape): Barre[] =>
  [1, 2, 3, 4].flatMap((finger) => {
    const from = fingers.indexOf(finger)
    const to = fingers.lastIndexOf(finger)
    return from === to ? [] : [{ fret: frets[from]!, from, to }]
  })
