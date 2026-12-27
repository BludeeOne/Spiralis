import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { HistoryItem } from '../types'
import { swapChord } from './swapChord.ts'

const chord = (name: string, root: number, suffix = ''): HistoryItem => ({ name, root, suffix, pcs: [] })
const C = chord('C', 0), C6 = chord('C6', 0, '6'), Am = chord('Am', 9, 'm'), Am7 = chord('Am7', 9, 'm7')
const song = [C, { ...C6, guesses: [Am, C, Am7] }, C]

test('the guess takes the place of the chord, and the chord becomes a guess', () => {
  assert.deepEqual(swapChord(song, 1, Am), [C, { ...Am, guesses: [C6, C, Am7] }, C])
})

test('swapping back brings the first chord back', () => {
  assert.deepEqual(swapChord(swapChord(song, 1, Am7), 1, C6)[1], { ...C6, guesses: [Am7, Am, C] })
})

test('a chord that is gone changes nothing', () => {
  assert.equal(swapChord(song, 3, Am), song)
})
