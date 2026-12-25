import assert from 'node:assert/strict'
import { test } from 'node:test'

import { chordTones } from './chordTones.ts'

const tones = (name: string, root: number, suffix: string, pcs: number[]) =>
  chordTones({ name, root, suffix, pcs }).map(({ note, role }) => `${note} ${role}`).join(', ')

test('a chord’s notes are listed from the root up, spelled from it', () => {
  assert.equal(tones('Cm', 0, 'm', [0, 3, 7]), 'C root, Eb 3rd, G 5th')
  assert.equal(tones('D7', 2, '7', [0, 2, 6, 9]), 'D root, F# 3rd, A 5th, C 7th')
  assert.equal(tones('Bbm', 10, 'm', [10, 1, 5]), 'Bb root, Db 3rd, F 5th')
})

test('a note is named by what it does in the chord', () => {
  assert.equal(tones('Csus2', 0, 'sus2', [0, 2, 7]), 'C root, D 2nd, G 5th')
  assert.equal(tones('Cadd9', 0, 'add9', [0, 2, 4, 7]), 'C root, D 9th, E 3rd, G 5th')
  assert.equal(tones('Csus4', 0, 'sus4', [0, 5, 7]), 'C root, F 4th, G 5th')
  assert.equal(tones('C6', 0, '6', [0, 4, 7, 9]), 'C root, E 3rd, G 5th, A 6th')
  assert.equal(tones('Bdim7', 11, 'dim7', [11, 2, 5, 8]), 'B root, D 3rd, F 5th, G# 7th')
})

test('a lit note says how far it is from the root', () => {
  const labels = (suffix: string, pcs: number[]) => chordTones({ name: `C${suffix}`, root: 0, suffix, pcs }).map((t) => t.label).join(' ')
  assert.equal(labels('m7', [0, 3, 7, 10]), 'R ♭3 5 ♭7')
  assert.equal(labels('maj7', [0, 4, 7, 11]), 'R 3 5 7')
  assert.equal(labels('sus2', [0, 2, 7]), 'R 2 5')
  assert.equal(labels('dim7', [0, 3, 6, 9]), 'R ♭3 ♭5 ♭♭7')
})
