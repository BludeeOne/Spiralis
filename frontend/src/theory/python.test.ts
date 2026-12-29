import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'

import { loadPyodide } from 'pyodide'

import { startPython, type Files, type Reply } from './python.ts'

const BACKEND = new URL('../../../backend/', import.meta.url)
const paths = ['app/__init__.py', 'app/answers.py', 'app/theory_bridge.py', ...readdirSync(new URL('theory', BACKEND)).filter((name) => name.endsWith('.py')).map((name) => `theory/${name}`)]
const files: Files = Object.fromEntries(paths.map((path) => [path, readFileSync(new URL(path, BACKEND), 'utf8')]))

let ask: (name: string, asked: object) => Reply
before(async () => { ask = await startPython(() => loadPyodide(), files) })

test('names a chord that was heard', () => {
  const { answer } = ask('heard', { chroma: [.9, 0, 0, 0, .8, 0, 0, 0, 0, 1, 0, .1], pcs: [0, 4, 9], bass: 9, history: [], style: null, key: null })
  const { chord, key, suggestions } = answer as { chord: { name: string }; key: object; suggestions: object[] }
  assert.equal(chord.name, 'Am')
  assert.ok(key)
  assert.ok(suggestions.length)
})

test('says why a chord can’t be read', () => {
  const { answer, refused } = ask('typed_chords', { text: 'Hx', history: [], style: null, key: null })
  assert.equal(answer, undefined)
  assert.match(refused!, /Hx/)
})

test('fingers every chord of the book', () => {
  const { chords } = ask('chord_book', { tuning: 'standard' }).answer as { chords: { shapes: object[] }[] }
  assert.equal(chords.length, 180)
  assert.ok(chords.every(({ shapes }) => shapes.length))
})
