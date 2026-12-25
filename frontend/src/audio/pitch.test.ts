import assert from 'node:assert/strict'
import { test } from 'node:test'

import { yin } from './pitch.ts'

const rate = 48000
const tone = (hz: number, peak: number) => Float32Array.from({ length: 4096 }, (_, i) => peak * Math.sin((2 * Math.PI * hz * i) / rate))

test('a quiet mic, like a phone\'s, still gives a pitch', () => {
  const hz = yin(tone(110, .002), rate, 5e-4)
  assert.ok(hz && Math.abs(hz - 110) < .5, `heard ${hz}`)
})

test('sound below the gate gives no pitch', () => {
  assert.equal(yin(tone(110, .002), rate, 4e-3), null)
})

test('hiss under a fading note doesn\'t pull the reading sharp', () => {
  let seed = 1
  const hiss = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5 }
  const hz = yin(tone(110, .002).map((x) => x + hiss() * .0012), rate, 5e-4)
  assert.ok(hz && Math.abs(1200 * Math.log2(hz / 110)) <= 6, `heard ${hz}`)
})
