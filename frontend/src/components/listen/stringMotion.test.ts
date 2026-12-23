import assert from 'node:assert/strict'
import { test } from 'node:test'

import { stringPaths, widthAt, type Pluck } from './stringMotion.ts'

const START = 45
const END = 590
const pluck: Pluck = { string: 0, from: 200, at: 10, until: Infinity }

const points = (path: string) => path.slice(1).split('L').map((p) => p.split(' ').map(Number))

test('shakes only between the fret and the end of the string', () => {
  const line = points(stringPaths([pluck], 100, START, END, 10.25).line)
  assert.ok(line.filter(([x]) => x < 200).every(([, y]) => y === 100))
  assert.ok(line.some(([x, y]) => x > 200 && Math.abs(y - 100) > 1))
  assert.deepEqual(line.at(-1), [END, 100])
})

test('gets smaller on its own until it is still', () => {
  const widths = [0.1, 1, 2, 3].map((age) => widthAt(pluck, END, 10 + age))
  assert.deepEqual(widths, [...widths].sort((a, b) => b - a))
  assert.equal(widthAt(pluck, END, 16), 0)
})

test('goes still quickly, but not at once, when it is played again', () => {
  const stopped = { ...pluck, until: 10.3 }
  assert.ok(widthAt(stopped, END, 10.31) > 0.8 * widthAt(pluck, END, 10.31))
  assert.equal(widthAt(stopped, END, 11), 0)
})
