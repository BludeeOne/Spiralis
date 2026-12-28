import assert from 'node:assert/strict'
import { test } from 'node:test'

import { struckChord, type Pressed } from './struckChord.ts'

/** Plays keys at these times in ms, 'up' for one let go. Gives the chords that were heard. */
function play(t: { mock: { timers: { enable: (o: { apis: ['setTimeout'] }) => void; tick: (ms: number) => void } } }, ...steps: [number, number, 'up'?][]) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const heard: Pressed[] = []
  const chord = struckChord((notes) => heard.push(notes))
  let held: number[] = []
  let now = 0
  for (const [at, midi, up] of steps) {
    t.mock.timers.tick(at - now)
    now = at
    held = held.filter((key) => key !== midi)
    if (!up) held.push(midi)
    chord.hear({ start: up ? null : { midi, force: 1 }, end: up ? [midi] : [], held })
  }
  t.mock.timers.tick(1000)
  return heard
}

test('three notes pressed together are a chord, its lowest note first', (t) => {
  assert.deepEqual(play(t, [0, 67], [12, 60], [20, 64]), [{ chroma: null, pcs: [0, 4, 7], bass: 0 }])
})

test('an inversion starts from its own bass', (t) => {
  assert.deepEqual(play(t, [0, 64], [5, 67], [10, 72]), [{ chroma: null, pcs: [4, 7, 0], bass: 4 }])
})

test('two hands make one chord, and a note counts once', (t) => {
  assert.deepEqual(play(t, [0, 45], [8, 60], [15, 64], [30, 57], [40, 69]), [{ chroma: null, pcs: [9, 0, 4], bass: 9 }])
})

test('a short stab counts', (t) => {
  assert.equal(play(t, [0, 60], [5, 64], [10, 67], [40, 60, 'up'], [45, 64, 'up'], [50, 67, 'up']).length, 1)
})

test('a melody is not a chord, also when its notes run into each other', (t) => {
  assert.deepEqual(play(t, [0, 60], [120, 62], [130, 60, 'up'], [240, 64], [250, 62, 'up'], [360, 65]), [])
})
test('notes added one by one are not a chord', (t) => {
  assert.deepEqual(play(t, [0, 60], [300, 64], [600, 67]), [])
})
test('a very fast run is not a chord', (t) => {
  assert.deepEqual(play(t, [0, 60], [45, 60, 'up'], [50, 62], [95, 62, 'up'], [100, 64], [145, 64, 'up'], [150, 65]), [])
})
test('two notes and an octave are not a chord', (t) => {
  assert.deepEqual(play(t, [0, 48], [5, 55], [10, 60]), [])
})

test('a bass note held from before belongs to the chord', (t) => {
  assert.deepEqual(play(t, [0, 48], [500, 64], [505, 67], [510, 70]), [{ chroma: null, pcs: [0, 4, 7, 10], bass: 0 }])
})

test('every chord is heard, one after the other', (t) => {
  assert.deepEqual(play(t, [0, 60], [5, 64], [10, 67], [400, 60, 'up'], [400, 64, 'up'], [400, 67, 'up'], [420, 57], [425, 60], [430, 64]).map(({ bass }) => bass), [0, 9])
})

test('nothing comes after it is stopped', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const heard: Pressed[] = []
  const chord = struckChord((notes) => heard.push(notes))
  for (const held of [[60], [60, 64], [60, 64, 67]]) chord.hear({ start: { midi: held.at(-1)!, force: 1 }, end: [], held })
  chord.stop()
  t.mock.timers.tick(1000)
  assert.deepEqual(heard, [])
})
