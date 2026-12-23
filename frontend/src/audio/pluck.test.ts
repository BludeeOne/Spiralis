import assert from 'node:assert/strict'
import { test } from 'node:test'

import { freqToNote, yin } from './pitch.ts'
import { pluck } from './pluck.ts'

test('every note on the neck is in tune, at both common sample rates', () => {
  for (const rate of [44100, 48000]) {
    for (let midi = 40; midi <= 86; midi++) { // open low E up to the highest note the tuner reads
      // one second in, once the pick noise is gone, and turned up so the tuner hears it
      const ringing = pluck(rate, midi).slice(rate, rate + 4096).map((x) => x * 20)
      const hz = yin(ringing, rate)
      assert.ok(hz, `no pitch heard for ${midi}`)
      const heard = freqToNote(hz)
      assert.equal(heard.midi, midi)
      assert.ok(Math.abs(heard.cents) <= 3, `${midi} is ${heard.cents} cents off`)
    }
  }
})

test('rings, then ends in silence', () => {
  const rate = 44100
  const sound = pluck(rate, 45)
  const loud = (sec: number) => Math.max(...sound.subarray(sec * rate, sec * rate + 2000).map(Math.abs))
  assert.ok(loud(2) > 0.005)
  assert.ok(loud(2) < loud(0))
  assert.ok(Math.abs(sound[sound.length - 1]) < 1e-5)
})
