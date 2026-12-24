import assert from 'node:assert/strict'
import { test } from 'node:test'

import { scaleName, scaleOptions, shownPick } from './scalePick.ts'

test('harmonic minor is offered in minor keys only', () => {
  const offered = (mode: string) => scaleOptions(mode).filter(([pick]) => pick === 'harmonic_minor').length
  assert.equal(offered('minor'), 1)
  assert.equal(offered('major'), 0)
})

test('harmonic minor becomes the full scale when the key turns major', () => {
  assert.equal(scaleName('harmonic_minor', 'minor'), 'harmonic_minor')
  assert.equal(scaleName('harmonic_minor', 'major'), 'ionian')
  assert.equal(shownPick('harmonic_minor', 'major'), 'full')
})
