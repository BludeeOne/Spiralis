import assert from 'node:assert/strict'
import { test } from 'node:test'

import { fittingScales, scaleName, scaleOptions, shownPick } from './scalePick.ts'

test('harmonic minor is offered in minor keys only', () => {
  const offered = (mode: string) => [...scaleOptions(mode), ...fittingScales(mode)].filter(([pick]) => pick === 'harmonic_minor').length
  assert.equal(offered('minor'), 2)
  assert.equal(offered('major'), 0)
})

test('harmonic minor becomes the full scale when the key turns major', () => {
  assert.equal(scaleName('harmonic_minor', 'minor'), 'harmonic_minor')
  assert.equal(scaleName('harmonic_minor', 'major'), 'ionian')
  assert.equal(shownPick('harmonic_minor', 'major'), 'full')
})

test('every button of the scales that fit is also in the dropdown', () => {
  for (const mode of ['major', 'minor']) {
    const options = scaleOptions(mode).map(([pick]) => pick)
    assert.ok(fittingScales(mode).every(([pick]) => options.includes(pick)))
  }
})
