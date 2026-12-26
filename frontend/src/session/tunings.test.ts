import assert from 'node:assert/strict'
import { test } from 'node:test'

import { TUNINGS } from './tunings.ts'

const PCS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

test('every letter names its string', () => {
  for (const { name, strings, letters } of Object.values(TUNINGS)) {
    assert.deepEqual(letters.map(([letter, flat]) => (PCS[letter] - (flat ? 1 : 0) + 12) % 12), strings.map((midi) => midi % 12), name)
  }
})
