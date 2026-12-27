import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { KeyInfo } from '../types'
import { midiFile, midiFileName, type MidiSong } from './midiFile.ts'

const BAR = 4 * 480

const key = (name: string): KeyInfo => ({ name, relative: null, tonic: 0, mode: name.split(' ')[1] })
const song = (change: Partial<MidiSong> = {}): MidiSong => ({
  title: 'Porch light', bpm: 90, key: key('C major'), instrument: 'piano',
  chords: [{ name: 'C', notes: [48, 64, 67] }, { name: 'Am', notes: [45, 60, 64] }], ...change,
})

interface Event { at: number; status: number; meta?: number; data: number[] }

/** Reads a file back the way music software does. Fails on anything that isn't a MIDI file. */
function read(file: Uint8Array) {
  const view = new DataView(file.buffer)
  const word = (at: number) => String.fromCharCode(...file.slice(at, at + 4))
  assert.equal(word(0), 'MThd')
  assert.equal(view.getUint32(4), 6)

  const tracks: Event[][] = []
  let at = 14
  while (at < file.length) {
    assert.equal(word(at), 'MTrk')
    const end = at + 8 + view.getUint32(at + 4)
    at += 8
    const number = () => {
      let value = 0
      for (;;) {
        const byte = file[at++]
        value = value * 128 + (byte & 127)
        if (byte < 128) return value
      }
    }
    const events: Event[] = []
    let now = 0
    while (at < end) {
      now += number()
      const status = file[at++]
      const meta = status === 0xff ? file[at++] : undefined
      const size = meta === undefined ? (status >> 4 === 0xc ? 1 : 2) : number()
      events.push({ at: now, status, meta, data: [...file.slice(at, at += size)] })
    }
    assert.equal(at, end)
    assert.equal(events.at(-1)?.meta, 0x2f)
    tracks.push(events)
  }
  assert.equal(view.getUint16(10), tracks.length)
  return { format: view.getUint16(8), beat: view.getUint16(12), tracks }
}

const metas = (events: Event[], kind: number) => events.filter(({ meta }) => meta === kind)
const text = ({ data }: Event) => new TextDecoder().decode(new Uint8Array(data))

test('every chord is held for its own bar', () => {
  const { beat, tracks: [, played] } = read(midiFile(song()))
  assert.equal(beat, 480)
  const notes = (status: number) => played.filter((event) => event.status === status).map(({ at, data }) => [at, data[0]])
  assert.deepEqual(notes(0x90), [[0, 48], [0, 64], [0, 67], [BAR, 45], [BAR, 60], [BAR, 64]])
  assert.deepEqual(notes(0x80), [[BAR, 48], [BAR, 64], [BAR, 67], [2 * BAR, 45], [2 * BAR, 60], [2 * BAR, 64]])
})

test('a note in two chords in a row is let go before it is played again', () => {
  const { tracks: [, played] } = read(midiFile(song()))
  assert.deepEqual(played.filter(({ at, data }) => at === BAR && data[0] === 64).map(({ status }) => status), [0x80, 0x90])
})

test('two strings on the same note are one note', () => {
  const { tracks: [, played] } = read(midiFile(song({ chords: [{ name: 'E', notes: [40, 59, 59, 64] }] })))
  assert.deepEqual(played.filter(({ status }) => status === 0x90).map(({ data }) => data[0]), [40, 59, 64])
})

test('a chord without a fingering keeps its bar, empty', () => {
  const { tracks } = read(midiFile(song({ chords: [{ name: 'C', notes: [48] }, { name: 'B', notes: [] }] })))
  assert.deepEqual(tracks.map((events) => events.at(-1)?.at), [2 * BAR, 2 * BAR])
})

test('the song brings its name, its speed and the name of every chord', () => {
  const { tracks: [about] } = read(midiFile(song({ title: 'Año nuevo ♭', bpm: 120 })))
  assert.deepEqual(metas(about, 0x03).map(text), ['Año nuevo ♭'])
  assert.deepEqual(metas(about, 0x51).map(({ data }) => data), [[0x07, 0xa1, 0x20]]) // 500,000 microseconds a beat
  assert.deepEqual(metas(about, 0x06).map((event) => [event.at, text(event)]), [[0, 'C'], [BAR, 'Am']])
})

test('the key is written as its sharps or flats, and left out when unknown', () => {
  const signature = (known: KeyInfo | null) => metas(read(midiFile(song({ key: known }))).tracks[0], 0x59).map(({ data }) => data)
  assert.deepEqual(signature(key('C major')), [[0, 0]])
  assert.deepEqual(signature(key('D major')), [[2, 0]])
  assert.deepEqual(signature(key('F# minor')), [[3, 1]])
  assert.deepEqual(signature(key('Bb major')), [[256 - 2, 0]])
  assert.deepEqual(signature(key('C minor')), [[256 - 3, 1]])
  assert.deepEqual(signature(key('G# major')), []) // eight sharps don't fit in a key signature
  assert.deepEqual(signature(null), [])
})

test('music software picks the sound of the song’s own instrument', () => {
  const sound = (instrument: MidiSong['instrument']) => read(midiFile(song({ instrument }))).tracks[1].find(({ status }) => status === 0xc0)?.data
  assert.deepEqual([sound('acoustic'), sound('electric'), sound('piano')], [[25], [27], [4]])
})

test('the file has the song’s name, without what a file name can’t hold', () => {
  assert.equal(midiFileName('Porch light'), 'Porch light.mid')
  assert.equal(midiFileName('AC/DC: "live"?'), 'AC DC live.mid')
  assert.equal(midiFileName('...'), 'Song.mid')
})
