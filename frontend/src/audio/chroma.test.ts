import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hearNotes } from './chroma.ts'

// plain tones. The low ones are kept well apart: closer than about 35 Hz, two of them blur into one peak
const strum = (hzs: number[], rate: number, sec = .45, loud = .1) =>
  Float32Array.from({ length: Math.round(rate * sec) }, (_, i) =>
    hzs.reduce((sum, hz) => sum + loud * Math.sin((2 * Math.PI * hz * i) / rate), 0))

const C = [130.81, 196, 329.63, 523.25, 659.26, 783.99]
const G_OVER_B = [123.47, 196, 293.66, 587.33, 783.99, 987.77]

for (const rate of [44100, 48000]) {
  test(`hears a C chord and its bass at ${rate} Hz`, () => {
    const heard = hearNotes(strum(C, rate), rate)
    assert.deepEqual(heard?.pcs, [0, 4, 7])
    assert.equal(heard?.bass, 0)
  })
}

test('the bass is the lowest note, not the name of the chord', () => {
  const heard = hearNotes(strum(G_OVER_B, 48000), 48000)
  assert.deepEqual(heard?.pcs, [2, 7, 11])
  assert.equal(heard?.bass, 11)
})

test('the quiet strings of a chord still count', () => {
  const loud = strum([82.41, 246.94], 48000)
  const quiet = strum([415.3], 48000, .45, .04)
  assert.deepEqual(hearNotes(loud.map((x, i) => x + quiet[i]), 48000)?.pcs, [4, 8, 11])
})

test('a low string under much louder ones is still the bass', () => {
  const loud = strum([246.94, 329.63, 392], 48000)
  const low = strum([110], 48000, .45, .015)
  assert.equal(hearNotes(loud.map((x, i) => x + low[i]), 48000)?.bass, 9)
})

test('silence is skipped, and a recording of only silence is nothing', () => {
  assert.equal(hearNotes(new Float32Array(24000), 48000), null)
  assert.equal(hearNotes(new Float32Array(0), 48000), null)

  const chord = strum(C, 48000, .5)
  const withGap = new Float32Array(72000)
  withGap.set(chord, 48000)
  assert.deepEqual(hearNotes(withGap, 48000)?.pcs, [0, 4, 7])
})
