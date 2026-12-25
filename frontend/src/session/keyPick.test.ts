import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readKeyName } from './keyName.ts'
import { KEY_NAMES } from './keyPick.ts'

test('every key is in its tonic\'s place', () => {
  for (const [mode, names] of Object.entries(KEY_NAMES)) {
    assert.deepEqual(names.map((name) => readKeyName(`${name} ${mode}`)?.tonic), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  }
})
