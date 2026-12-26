import assert from 'node:assert/strict'
import { test } from 'node:test'

import { draftOf, fingerprint, isSavedBy, MAX_SONG_CHORDS, parseDraft, withChord, type SongDraft } from './songDraft.ts'

const C = { name: 'C', pcs: [0, 4, 7], root: 0, suffix: '' }
const Am = { name: 'Am', pcs: [9, 0, 4], root: 9, suffix: 'm' }
const porch: SongDraft = { id: 4, owner: 1, title: 'Porch song', chords: [C, Am], style: 'pop', guitar: 'acoustic', capo: 3, tuning: 'standard', picked_key: null, bpm: null, saved: null }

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
  assert.notEqual(fingerprint({ ...porch, tuning: 'drop_d' }), saved)
  assert.notEqual(fingerprint({ ...porch, picked_key: { tonic: 0, mode: 'major' } }), saved)
  assert.notEqual(fingerprint({ ...porch, bpm: 120 }), saved)
})

test('an opened song counts as saved until it changes, and only for its account', () => {
  const { title, chords, style, guitar, capo, tuning } = porch
  const picked_key = { tonic: 7, mode: 'major' } as const
  const opened = draftOf({ id: 4, title, chords, style, guitar, capo, tuning, picked_key, bpm: 75, key_name: 'C major', updated_at: '2026-12-24T20:00:00Z' }, 1)
  assert.deepEqual(opened.picked_key, picked_key)
  assert.equal(opened.bpm, 75)
  assert.equal(isSavedBy(opened, 1), true)
  assert.equal(isSavedBy(opened, 2), false)
  assert.equal(isSavedBy({ ...opened, chords: [C] }, 1), false)
})

test('a chord goes to the end of the song, or starts one', () => {
  assert.deepEqual(withChord(porch, C), { ...porch, chords: [C, Am, C] })
  assert.deepEqual(withChord(null, Am)?.chords, [Am])
  assert.equal(withChord({ ...porch, chords: Array(MAX_SONG_CHORDS).fill(C) }, Am), null)
})
