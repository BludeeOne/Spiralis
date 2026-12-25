import assert from 'node:assert/strict'
import { test } from 'node:test'

import { keyStep, stepAngle } from './dialLayout.ts'
import { SKY, skyChords, skyThreads } from './skyLayout.ts'

const key = (tonic: number, mode = 'major') => ({ name: '', relative: null, tonic, mode })
const sky = (tonic: number) => skyChords(key(tonic), { angle: stepAngle(keyStep(key(tonic))), lift: 0 })

test('a key’s seven stars are all in sight, with room between them for a name', () => {
  for (let tonic = 0; tonic < 12; tonic++) {
    const own = sky(tonic).filter((c) => c.mood)
    assert.equal(own.length, 7)
    for (const c of own) {
      assert.ok(Math.abs(c.x) < SKY.width / 2 - 14 && c.y > -SKY.height / 2 + 14 && c.y < SKY.height / 2 - 34, `${c.add} with the key on ${tonic}`)
      for (const other of own) assert.ok(c === other || Math.hypot(c.x - other.x, c.y - other.y) > 48, `${c.add} by ${other.add}`)
    }
  }
})

test('one line of threads joins the key’s seven stars', () => {
  for (const k of [key(0), key(5), key(9, 'minor'), key(6)]) {
    const own = skyThreads(k).filter((t) => t.lit)
    const ids = new Set(own.flatMap((t) => [t.from, t.to]))
    const mine = skyChords(k, { angle: stepAngle(keyStep(k)), lift: 0 }).filter((c) => c.mood).map((c) => c.id)
    assert.deepEqual([...ids].sort(), mine.sort())
    assert.equal(own.length, 6)
  }
})

test('every thread ends at a star', () => {
  const ids = skyChords(null, { angle: stepAngle(0), lift: 1 }).map((c) => c.id)
  assert.ok(skyThreads(null).every((t) => ids.includes(t.from) && ids.includes(t.to)))
})

test('borrowed chords come into sight, clear of the key’s own', () => {
  const c = key(0), place = { angle: stepAngle(0), lift: 0 }
  for (const [guests, names] of [[['major2'], ['D']], [['major2', 'major3', 'minor4'], ['D', 'A', 'C#m']], [['major8', 'major9'], ['Ab', 'Eb']]]) {
    const chords = skyChords(c, place, guests)
    const found = chords.filter((d) => guests.includes(d.id))
    assert.deepEqual(found.map((d) => d.add), names)
    for (const guest of found) {
      assert.ok(Math.abs(guest.x) < SKY.width / 2 - 20 && guest.y < SKY.height / 2 - 34)
      for (const other of [...chords.filter((d) => d.mood), ...found]) {
        assert.ok(guest === other || Math.hypot(guest.x - other.x, guest.y - other.y) > 48, `${guest.add} by ${other.add}`)
      }
    }
  }
})
