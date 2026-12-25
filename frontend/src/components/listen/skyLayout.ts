/** skyLayout.ts — the dial's chords as stars of one loose sky, for the phone. The sky turns to have the key at the top,
    where its seven chords make a constellation. */

import type { KeyInfo } from '../../types'
import { dialChords, keyStep, point, type DialChord, type DialPlace } from './dialLayout.ts'

export const SKY = { width: 390, height: 280 }

const CLOSE = .8 // zoomed in on a key
const FAR = .39 // all of the sky
const UP = -90 // where the key is, in degrees
const MIDDLE = -283 // of a key's chords, when they are at the top

/** A number from -1 to 1 that is always the same for the same star. */
const stray = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return (s - Math.floor(s)) * 2 - 1
}

// how far each star is from its place on the dial, or it would still look like one
const strayFrom = (id: string) => {
  const n = Number(id.slice(5)) + (id.startsWith('minor') ? 40 : 1)
  return { x: stray(n) * 20, y: stray(n + 80) * 20 }
}

/** Where the sky is: how far it's turned and zoomed, and how far up its middle is. */
export const skyView = ({ angle, lift }: DialPlace) => ({
  turn: UP - angle,
  zoom: CLOSE * (1 - lift) + FAR * lift,
  middle: MIDDLE * (1 - lift) + 26 * lift, // all of it sits a little higher
})

// where borrowed chords come to, below the key's outer stars and clear of the other ones
const GUEST_SPOTS = [{ x: 164, y: 78 }, { x: 88, y: 92 }, { x: 172, y: 22 }]

/** Every star, by where it is in a SKY-sized view with 0,0 in the middle. Guests are the ids of chords that have to be
    in sight: one that's borrowed from another key comes to the edge of this one. */
export function skyChords(key: KeyInfo | null, place: DialPlace, guests: (string | null)[] = []): DialChord[] {
  const { turn, zoom, middle } = skyView(place)
  const taken = { left: 0, right: 0 }

  // the diminished chord changes with the key, so it's left out on the way from one to another
  const shown = dialChords(key, { angle: UP, lift: place.lift, turn }, 1).filter((chord) => chord.id !== 'dim' || place.lift < .3)
  return shown.map((chord) => {
    if (chord.id === 'dim') return { ...chord, x: 12, y: (chord.y - 24 - middle) * zoom }

    const off = strayFrom(chord.id)
    const right = point(off.x, turn), down = point(off.y, turn + 90)
    const x = (chord.x + right.x + down.x) * zoom, y = (chord.y + right.y + down.y - middle) * zoom
    if (chord.mood || !guests.includes(chord.id)) return { ...chord, x, y }

    const side = x < 0 ? 'left' : 'right'
    const spot = GUEST_SPOTS[taken[side]++ % GUEST_SPOTS.length]
    const spotX = side === 'left' ? -spot.x : spot.x
    // it only comes over once the view is close
    return { ...chord, x: x * place.lift + spotX * (1 - place.lift), y: y * place.lift + spot.y * (1 - place.lift) }
  })
}

/** The faint lines that join the stars, as pairs of chord ids. The key's own seven make one line of them. */
export function skyThreads(key: KeyInfo | null): { from: string; to: string; lit: boolean }[] {
  const at = (step: number) => (step + 12) % 12
  const home = key && keyStep(key)
  const line = home === null ? [] : [
    `major${at(home - 1)}`, `minor${at(home - 1)}`, `minor${home}`, `major${home}`, `major${at(home + 1)}`, `minor${at(home + 1)}`, 'dim',
  ]
  const own = line.slice(1).map((to, i) => ({ from: line[i], to, lit: true }))

  const others = Array.from({ length: 12 }, (_, step) => [
    { from: `major${step}`, to: `minor${step}`, lit: false },
    { from: `minor${step}`, to: `${step % 3 ? 'minor' : 'major'}${at(step + 1 - 12)}`, lit: false },
  ]).flat().filter(({ from, to }) => !line.includes(from) || !line.includes(to))
  return [...own, ...others]
}
