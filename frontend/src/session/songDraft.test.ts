import assert from 'node:assert/strict'
import { test } from 'node:test'

import { fingerprint, parseDraft, type SongDraft } from './songDraft.ts'

const C = { name: 'C', pcs: [0, 4, 7], root: 0, suffix: '' }
const Am = { name: 'Am', pcs: [9, 0, 4], root: 9, suffix: 'm' }
const porch: SongDraft = { id: 4, owner: 1, title: 'Porch song', chords: [C, Am], style: 'pop', guitar: 'acoustic', capo: 3, saved: null }

test('a kept song comes back as it was', () => {
  assert.deepEqual(parseDraft(JSON.stringify(porch)), porch)
})

test('anything that is not a song is left out', () => {
  for (const text of [null, 'null', '{', '[]', '{}', '"C"']) {
    assert.equal(parseDraft(text), null)
  }
})

test('only a change to the song itself needs saving', () => {
  const saved = fingerprint(porch)
  assert.equal(fingerprint({ ...porch, title: 'Porch song ' }), saved)
  assert.notEqual(fingerprint({ ...porch, title: 'Loud song' }), saved)
  assert.notEqual(fingerprint({ ...porch, chords: [Am, C] }), saved)
  assert.notEqual(fingerprint({ ...porch, capo: 0 }), saved)
})
