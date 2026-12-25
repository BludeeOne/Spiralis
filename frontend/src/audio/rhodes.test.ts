import assert from 'node:assert/strict'
import { test } from 'node:test'

import { freqToNote, yin } from './pitch.ts'
import { rhodes } from './rhodes.ts'

const RATE = 44100
const loudness = (sound: Float32Array, from: number, to: number) => {
  const part = sound.subarray(from * RATE, to * RATE)
  return Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length)
}

test('every note the tuner can read is in tune, at both common sample rates', () => {
  for (const rate of [44100, 48000]) {
    for (let midi = 40; midi <= 86; midi++) {
      const hz = yin(rhodes(rate, midi, 1).slice(rate / 4, rate / 4 + 4096), rate)
      assert.ok(hz, `no pitch heard for ${midi}`)
      const heard = freqToNote(hz)
      assert.equal(heard.midi, midi)
      assert.ok(Math.abs(heard.cents) <= 3, `${midi} is ${heard.cents} cents off`)
    }
  }
})

test('it swells in: the first moment is never the loudest', () => {
  for (const midi of [36, 48, 60, 72]) {
    const sound = rhodes(RATE, midi)
    assert.ok(loudness(sound, 0, 0.01) < loudness(sound, 0.05, 0.1) / 2)
    assert.ok(loudness(sound, 0, 0.12) < loudness(sound, 0.12, 0.4) * 1.1)
  }
})

test('rings, then ends in silence, from the lowest key to the highest', () => {
  for (const midi of [21, 60, 108]) {
    const sound = rhodes(RATE, midi)
    assert.ok(loudness(sound, 1, 1.5) < loudness(sound, 0.1, 0.4))
    assert.ok(Math.abs(sound[sound.length - 1]) < 1e-4)
    assert.ok(sound.every((x) => Math.abs(x) < 0.5))
  }
})
