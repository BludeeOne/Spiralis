/** dialLayout.ts — the circle of fifths as a dial, which the constellations are laid out from: majors outside, minors inside, C at the top.
    A key's seven chords are always neighbors, so one section covers them all. */

import type { HistoryItem, KeyInfo } from '../../types'

const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F']
const MINORS = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'Bb', 'F', 'C', 'G', 'D']
const DIMS = ['B', 'F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'C', 'G', 'D', 'A', 'E']

// the circle closes where F# major meets Db major, so each spells its neighbor its own way
const SPELLED: Record<string, string> = { '6 major 7': 'C#', '6 minor 7': 'A#', '7 major 6': 'Gb', '7 minor 6': 'Eb' }

export type Mood = 'home' | 'bright' | 'moody'
type Quality = 'major' | 'minor'

/** Where the view is: the direction of the key's section, and how far back it stands (0 close to the section, 1 all of the dial). */
export interface DialPlace {
  angle: number
  lift: number
}

export interface DialChord {
  id: string
  add: string // what gets typed into the song
  label: string // what the sky says
  x: number
  y: number
  lit: boolean // in the key's section
  mood: Mood | null // null outside the key
}

/** A spot on the dial, by its distance from the middle and its direction. */
export const point = (radius: number, degrees: number) => {
  const a = degrees * Math.PI / 180
  return { x: radius * Math.cos(a), y: radius * Math.sin(a) }
}

/** The way a step of the circle points, in degrees: 0 is up, at C. */
export const stepAngle = (step: number) => step * 30 - 90

/** The shorter way around from one direction to another, in degrees. */
export const turnBetween = (from: number, to: number) => (((to - from) % 360) + 540) % 360 - 180

/** The key's step on the circle. A minor key shares its relative major's. */
export const keyStep = ({ tonic, mode }: KeyInfo) => (mode === 'minor' ? tonic + 3 : tonic) * 7 % 12

/** The chord's place on the dial, by its triad: G7 is on G. Null for a diminished chord from another key, which isn't on it. */
export function chordId({ root, suffix }: Pick<HistoryItem, 'root' | 'suffix'>, key: KeyInfo): string | null {
  if (suffix.startsWith('dim') || suffix === 'm7b5') return (root + 1) * 7 % 12 === keyStep(key) ? 'dim' : null
  const minor = suffix.startsWith('m') && !suffix.startsWith('maj')
  return minor ? `minor${(root + 3) * 7 % 12}` : `major${root * 7 % 12}`
}

/** What a triad is to the key. Null when it's borrowed from another. */
function moodAt(quality: Quality, step: number, key: KeyInfo): Mood | null {
  const home = keyStep(key)
  if (![0, 1, 11].includes((step - home + 12) % 12)) return null
  if (step === home && quality === key.mode) return 'home'
  return quality === 'minor' ? 'moody' : 'bright'
}

/** The same for any chord, by its triad. */
export function chordMood(chord: Pick<HistoryItem, 'root' | 'suffix'>, key: KeyInfo): Mood | null {
  const id = chordId(chord, key)
  if (id === null || id === 'dim') return id && 'moody'
  const quality = id.startsWith('minor') ? 'minor' : 'major'
  return moodAt(quality, Number(id.slice(5)), key)
}

/** Every chord on the dial, with the key's section pointing one way and the dial turned another. */
export function dialChords(key: KeyInfo | null, angle: number, turn: number): DialChord[] {
  const home = key && keyStep(key)
  const wayTo = (step: number) => stepAngle(step) + turn

  const ring = (quality: Quality, names: string[], radius: number) => names.map((usual, step): DialChord => {
    // the section can still be on its way to the key
    const lit = home !== null && Math.abs(turnBetween(angle, wayTo(step))) < 45
    const name = (SPELLED[`${home} ${quality} ${step}`] ?? usual) + (quality === 'minor' ? 'm' : '')
    return { id: `${quality}${step}`, add: name, label: name, ...point(radius, wayTo(step)), lit, mood: key && moodAt(quality, step, key) }
  })

  const chords = [...ring('major', MAJORS, 398), ...ring('minor', MINORS, 268)]
  if (home !== null) {
    const dim = DIMS[(Math.round((angle - turn + 90) / 30) % 12 + 12) % 12] // of the key the section is over
    chords.push({ id: 'dim', add: `${dim}dim`, label: `${dim}°`, ...point(158, angle), lit: true, mood: 'moody' })
  }
  return chords
}
