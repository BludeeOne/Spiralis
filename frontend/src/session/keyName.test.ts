import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readKeyName } from './keyName.ts'

const read = (name: string) => {
  const key = readKeyName(name)
  return key && [key.tonic, key.mode]
}

test('reads a key from its name', () => {
  assert.deepEqual(read('C major'), [0, 'major'])
  assert.deepEqual(read('Bb minor'), [10, 'minor'])
  assert.deepEqual(read('F# major'), [6, 'major'])
  assert.deepEqual(read('Cb major'), [11, 'major'])
})

test('anything else is no key', () => {
  for (const name of [null, '', 'C', 'H major', 'C dorian']) assert.equal(readKeyName(name), null)
})
