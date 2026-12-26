import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { HistoryItem } from '../../types'
import { readKeyName } from '../../session/keyName.ts'
import { songSky } from './songSky.ts'

const chord = (name: string): HistoryItem => {
  const [, letter, suffix] = name.match(/^([A-G]#?)(.*)$/)!
  return { name, pcs: [], root: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(letter), suffix }
}
const sky = (chords: string, key: string | null, id = 1) => songSky({ id, chords: chords.split(' ').map(chord) }, readKeyName(key))
const labels = (made: ReturnType<typeof sky>) => made.stars.map(({ label }) => label).sort()

test('a song has a star for each of its chords and a line for each change', () => {
  const { stars, lines } = sky('G D Em C G D C C', 'G major')
  assert.deepEqual(stars.map(({ label }) => label).sort(), ['C', 'D', 'Em', 'G'])
  assert.equal(lines.length, 5) // G D, D Em, Em C, C G, D C: the last C stays where it is
})

test('a chord the song uses more is a bigger star', () => {
  const { stars } = sky('A A A E', 'A major')
  const size = (label: string) => stars.find((star) => star.label === label)!.size
  assert.ok(size('A') > size('E'))
})

test('the same changes in another key are about the same shape', () => {
  const shape = (made: ReturnType<typeof sky>) => made.stars.map(({ mood }) => mood).sort()
  assert.deepEqual(shape(sky('G D Em C', 'G major')), shape(sky('C G Am F', 'C major')))
  assert.equal(sky('G D Em C', 'G major').lines.length, sky('C G Am F', 'C major').lines.length)
})

test('every star is in view and clear of the others, with many borrowed chords and at any tilt', () => {
  const all = 'C C# D D# E F F# G G# A A# B Cm C#m Dm D#m Em Fm F#m Gm G#m Am A#m Bm'
  for (let id = 0; id < 25; id++) {
    for (const chords of ['C', 'C F', 'C D A E B', all]) {
      const { stars, view } = sky(chords, 'C major', id)
      const [left, top, width, height] = view!
      assert.equal(stars.length, chords.split(' ').length)
      for (const star of stars) {
        assert.ok(star.x > left + 12 && star.x < left + width - 12 && star.y > top + 30 && star.y < top + height - 30, `${star.label} of ${chords}, song ${id}`)
        for (const other of stars) assert.ok(star === other || Math.hypot(star.x - other.x, star.y - other.y) >= 57.9, `${star.label} by ${other.label}, song ${id}`)
      }
    }
  }
})

test('a song without a key counts from its first chord', () => {
  assert.equal(sky('Am F', null).stars.find(({ label }) => label === 'Am')!.mood, 'home')
  assert.equal(sky('Cmaj7 F', null).stars.find(({ label }) => label === 'C')!.mood, 'home')
})

test('a chord the sky has no place for is left out', () => {
  assert.deepEqual(labels(sky('C D#dim G', 'C major')), ['C', 'G'])
  assert.equal(sky('D#dim', 'C major').view, null)
  // but it keeps its turn, for when the song plays
  assert.deepEqual(sky('C D#dim G', 'C major').starOf, ['major0', null, 'major1'])
})
