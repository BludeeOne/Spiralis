import assert from 'node:assert/strict'
import { test } from 'node:test'

import { freqToNote, yin } from './pitch.ts'
import { ACOUSTIC, ELECTRIC, pluck } from './pluck.ts'

for (const [name, strings] of Object.entries({ acoustic: ACOUSTIC, electric: ELECTRIC })) {
  test(`every note on the ${name} neck is in tune, at both common sample rates`, () => {
    for (const rate of [44100, 48000]) {
      for (let midi = 40; midi <= 86; midi++) { // open low E up to the highest note the tuner reads
        const fret = midi % 13 // the tone changes up the neck, the pitch may not
        // one second in, once the pick noise is gone, and turned up so the tuner hears it
        const ringing = pluck(rate, midi, fret, strings).slice(rate, rate + 4096).map((x) => x * 20)
        const hz = yin(ringing, rate)
        assert.ok(hz, `no pitch heard for ${midi}`)
        const heard = freqToNote(hz)
        assert.equal(heard.midi, midi)
        assert.ok(Math.abs(heard.cents) <= 3, `${midi} is ${heard.cents} cents off`)
      }
    }
  })
}

test('rings, then ends in silence', () => {
  const rate = 44100
  const sound = pluck(rate, 45, 0)
  const loud = (sec: number) => Math.max(...sound.subarray(sec * rate, sec * rate + 2000).map(Math.abs))
  assert.ok(loud(2) > 0.005)
  assert.ok(loud(2) < loud(0))
  assert.ok(Math.abs(sound[sound.length - 1]) < 1e-5)
})

test('the same note is rounder on a thicker string, further up the neck', () => {
  const rate = 48000
  // how much of the sound is jumps from one sample to the next: the higher, the brighter
  const brightness = (fret: number) => {
    const sound = pluck(rate, 60, fret).subarray(0, rate)
    return sound.reduce((sum, x, i) => sum + (x - (sound[i - 1] ?? 0)) ** 2, 0) / sound.reduce((sum, x) => sum + x * x, 0)
  }
  assert.ok(brightness(1) > brightness(5)) // C on the B string, then the G string
  assert.ok(brightness(5) > brightness(10)) // and the D string
})
