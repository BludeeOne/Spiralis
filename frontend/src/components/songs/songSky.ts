/** songSky.ts — a saved song as a constellation: its chords are stars, and the lines are its changes from one to another.
    The stars are where the Listen page's sky has them, so songs with the same changes look alike */
import type { HistoryItem, KeyInfo } from '../../types'
import { chordId, keyStep, stepAngle, type DialChord } from '../listen/dialLayout.ts'
import { SKY, skyChords } from '../listen/skyLayout.ts'

const STRETCH = 1.35 // up and down, or a few chords would make a flat line
const APART = 58 // or two names would run together
const ROOM = { side: 10, above: 42, below: 50 } // for the glow, and the chord's name under it

export interface SongStar extends Pick<DialChord, 'id' | 'label' | 'mood' | 'x' | 'y'> {
  size: number // a chord the song uses more is a bigger star
}

export interface SongLine {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** The key a song counts from: its own, or its first chord when it was saved without one. */
const keyOf = (chords: HistoryItem[], key: KeyInfo | null): KeyInfo =>
  key ?? { name: '', relative: null, tonic: chords[0].root, mode: /^m(?!aj)/.test(chords[0].suffix) ? 'minor' : 'major' }

/** The line between two stars, with room left around each. */
function between(a: SongStar, b: SongStar): SongLine {
  const x = b.x - a.x, y = b.y - a.y, gap = 16 / Math.hypot(x, y)
  return { x1: a.x + x * gap, y1: a.y + y * gap, x2: b.x - x * gap, y2: b.y - y * gap }
}

/** The song's stars, the lines between them, the view that fits them all and the star of each chord in turn. The id tilts each song its own way. */
export function songSky({ id: songId, chords }: { id: number; chords: HistoryItem[] }, songKey: KeyInfo | null) {
  const key = keyOf(chords, songKey)
  const starOf = chords.map((chord) => chordId(chord, key))
  const path = starOf.filter((id) => id !== null)
  const used = skyChords(key, { angle: stepAngle(keyStep(key)), lift: 0 }, path).filter(({ id }) => path.includes(id))

  const tilt = (songId * 7 % 25 - 12) * Math.PI / 180
  const stars: SongStar[] = []
  for (const { id, label, mood, x, y: flat } of used) {
    const y = flat * STRETCH
    const at = { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) }
    // the sky has room for a few borrowed chords, and a song can have more
    while (stars.some((other) => Math.hypot(other.x - at.x, other.y - at.y) < APART)) at.y += APART
    stars.push({ id, label, mood, ...at, size: 13 + 3.2 * Math.min(path.filter((other) => other === id).length, 4) })
  }

  const find = (id: string) => stars.find((star) => star.id === id)!
  const changes = new Set(path.slice(1).map((id, i) => [path[i], id].sort().join(' ')))
  const lines = [...changes].map((change) => change.split(' ')).filter(([a, b]) => a !== b).map(([a, b]) => between(find(a), find(b)))

  const xs = stars.map(({ x }) => x), ys = stars.map(({ y }) => y)
  const width = Math.max(SKY.width + 2 * ROOM.side, Math.max(...xs) - Math.min(...xs) + 6 * ROOM.side)
  const top = Math.min(...ys) - ROOM.above
  const view = stars.length ? [(Math.min(...xs) + Math.max(...xs) - width) / 2, top, width, Math.max(...ys) + ROOM.below - top] : null
  return { stars, lines, view, starOf }
}
