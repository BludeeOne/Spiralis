/** dial.ts — where everything sits on the dial: the circle of fifths, majors outside, minors inside, C at the top.
    A key's seven chords are always neighbors, so one red section covers them all. */

import type { KeyInfo } from '../../types'

const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F']
const MINORS = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'Bb', 'F', 'C', 'G', 'D']
const DIMS = ['B', 'F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'C', 'G', 'D', 'A', 'E']

// the circle closes where F# major meets Db major, so each spells its neighbor its own way
const SPELLED: Record<string, string> = { '6 major 7': 'C#', '6 minor 7': 'A#', '7 major 6': 'Gb', '7 minor 6': 'Eb' }

export const RIM = 500
export const RINGS = { outer: 474, minors: 325, dims: 212, hub: 104 }

const VIEW = { width: 780, height: 700 } // on a full-size screen, in px
const CENTER = { x: 406, y: 328 }
const NAME_SIZE = 54

export type Mood = 'home' | 'bright' | 'moody'

export interface DialChord {
  id: string
  add: string // what gets typed into the song
  label: string // what the dial says
  x: number
  y: number
  size: number
  mood: Mood | null // null outside the key
}

/** A spot on the dial, by its distance from the middle and its direction. */
export const point = (radius: number, degrees: number) => {
  const a = degrees * Math.PI / 180
  return { x: radius * Math.cos(a), y: radius * Math.sin(a) }
}

/** The way a step of the circle points, in degrees: 0 is up, at C. */
export const stepAngle = (step: number) => step * 30 - 90

/** The key's step on the circle. A minor key shares its relative major's. */
export const keyStep = ({ tonic, mode }: KeyInfo) => (mode === 'minor' ? tonic + 3 : tonic) * 7 % 12

/** The part of the dial in sight: the key's section, or all of it before there is a key. */
export function dialView(step: number | null) {
  let zoom = .66
  let middle = { x: 0, y: 0 }

  if (step !== null) {
    const edge = [-45, -30, -15, 0, 15, 30, 45].flatMap((d) =>
      [RINGS.hub, RINGS.outer].map((r) => point(r, stepAngle(step) + d)))
    const xs = edge.map((p) => p.x), ys = edge.map((p) => p.y)
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    zoom = Math.min(1.26, VIEW.width / (right - left), 650 / (bottom - top))
    middle = { x: (left + right) / 2, y: (top + bottom) / 2 }
  }

  const [x, y, width, height] = [middle.x - CENTER.x / zoom, middle.y - CENTER.y / zoom, VIEW.width / zoom, VIEW.height / zoom]
  return {
    zoom,
    viewBox: [x, y, width, height].map((n) => n.toFixed(1)).join(' '),
    shows: (p: { x: number; y: number }) => p.x > x && p.x < x + width && p.y > y && p.y < y + height,
  }
}

/** Every chord on the dial. Names keep their size on screen however far the view is zoomed. */
export function dialChords(key: KeyInfo | null, zoom: number): DialChord[] {
  const home = key && keyStep(key)

  const ring = (quality: 'major' | 'minor', names: string[], radius: number) => names.map((usual, step): DialChord => {
    const minor = quality === 'minor'
    const inKey = home !== null && [0, 1, 11].includes((step - home + 12) % 12)
    const root = SPELLED[`${home} ${quality} ${step}`] ?? usual
    const isHome = step === home && quality === key?.mode
    const scale = inKey ? (minor ? .8 : 1) : (minor ? .54 : .62)
    const name = root + (minor ? 'm' : '')

    return {
      id: `${quality}${step}`, add: name, label: pretty(name), ...point(radius, stepAngle(step)),
      size: NAME_SIZE * scale / zoom, mood: !inKey ? null : isHome ? 'home' : minor ? 'moody' : 'bright',
    }
  })

  const chords = [...ring('major', MAJORS, 398), ...ring('minor', MINORS, 268)]
  if (home !== null) {
    chords.push({
      id: 'dim', add: `${DIMS[home]}dim`, label: `${pretty(DIMS[home])}°`, ...point(158, stepAngle(home)),
      size: NAME_SIZE * .72 / zoom, mood: 'moody',
    })
  }
  return chords
}

const pretty = (name: string) => name.replace('b', '♭')
