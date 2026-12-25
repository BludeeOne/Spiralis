import assert from 'node:assert/strict'
import { test } from 'node:test'

import { noteName } from './noteName.ts'

const names = (keyName: string, pcs: number[]) => pcs.map((pc) => noteName(pc, pcs[0], pcs, keyName)).join(' ')

test('every note of a scale gets its own letter', () => {
  assert.equal(names('C major', [0, 2, 3, 5, 7, 9, 10]), 'C D E♭ F G A B♭') // Dorian
  assert.equal(names('F# major', [6, 8, 10, 11, 1, 3, 5]), 'F♯ G♯ A♯ B C♯ D♯ E♯')
  assert.equal(names('Bb minor', [10, 0, 1, 3, 5, 6, 8]), 'B♭ C D♭ E♭ F G♭ A♭')
})

test('a pentatonic skips letters', () => {
  assert.equal(names('E major', [4, 6, 8, 11, 1]), 'E F♯ G♯ B C♯')
  assert.equal(names('C minor', [0, 3, 5, 7, 10]), 'C E♭ F G B♭')
})

test('Lydian raises its 4th and Locrian lowers its 5th', () => {
  assert.equal(names('C major', [0, 2, 4, 6, 7, 9, 11]), 'C D E F♯ G A B')
  assert.equal(names('C major', [0, 1, 3, 5, 6, 8, 10]), 'C D♭ E♭ F G♭ A♭ B♭')
})
