/**
 * midiFile.ts — writes a song as a MIDI file, for music software to open.
 *
 * A MIDI file is a list of what to do and how long to wait before it, in ticks. This one has two
 * tracks: one about the song (name, speed, key, chord names) and one with its notes.
 */
import type { Instrument } from '../session/guitars'
import type { KeyInfo } from '../types'

const BEAT = 480 // ticks
const BAR = 4 * BEAT // every chord lasts one, the same as in songBeat.ts
const LOUDNESS = 80 // of 127

const SOUNDS: Record<Instrument, number> = { acoustic: 25, electric: 27, piano: 4 } // General MIDI: steel strings, clean electric, Rhodes

const FIFTHS: Record<string, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 }

const NAME = 0x03
const CHORD = 0x06
const SPEED = 0x51
const METER = 0x58
const KEY = 0x59
const END = 0x2f

export interface MidiSong {
  title: string
  bpm: number
  key: KeyInfo | null
  instrument: Instrument
  chords: { name: string; notes: number[] }[] // the notes as MIDI numbers
}

interface Event {
  at: number // ticks from the start
  bytes: number[]
}

const bytesOf = (value: number, count: number) => Array.from({ length: count }, (_, i) => (value >>> (8 * (count - 1 - i))) & 255)
const letters = (text: string) => [...new TextEncoder().encode(text)]

/** Seven bits to a byte, and every byte but the last starts with a 1. */
const varying = (value: number): number[] => {
  const bytes = [value & 127]
  while ((value >>>= 7)) bytes.unshift((value & 127) | 128)
  return bytes
}

const meta = (at: number, kind: number, data: number[]): Event => ({ at, bytes: [0xff, kind, ...varying(data.length), ...data] })

/** Events in the order they happen. */
function track(events: Event[]): number[] {
  let now = 0
  const body = events.flatMap(({ at, bytes }) => {
    const wait = at - now
    now = at
    return [...varying(wait), ...bytes]
  })
  return [...letters('MTrk'), ...bytesOf(body.length, 4), ...body]
}

/** Sharps count up and flats down, from -7 to 7. A key with more of them, like G# major, can't be written. */
function keySignature({ name, mode }: KeyInfo): number[] | null {
  const shift = name[1] === '#' ? 7 : name[1] === 'b' ? -7 : 0
  const sharps = FIFTHS[name[0]] + shift - (mode === 'minor' ? 3 : 0)
  return Math.abs(sharps) <= 7 ? [sharps & 255, mode === 'minor' ? 1 : 0] : null
}

export function midiFile({ title, bpm, key, instrument, chords }: MidiSong): Uint8Array<ArrayBuffer> {
  const signature = key && keySignature(key)
  const end = meta(chords.length * BAR, END, [])

  const about = track([
    meta(0, NAME, letters(title)),
    meta(0, SPEED, bytesOf(Math.round(60_000_000 / bpm), 3)), // microseconds a beat
    meta(0, METER, [4, 2, 24, 8]), // 4/4; the rest is the usual click
    ...(signature ? [meta(0, KEY, signature)] : []),
    ...chords.map(({ name }, i) => meta(i * BAR, CHORD, letters(name))),
    end,
  ])

  const played = track([
    meta(0, NAME, letters('Chords')),
    { at: 0, bytes: [0xc0, SOUNDS[instrument]] },
    ...chords.flatMap(({ notes }, i) => {
      const once = [...new Set(notes)] // two strings can play the same note, a key can't be down twice
      return [
        ...once.map((note) => ({ at: i * BAR, bytes: [0x90, note, LOUDNESS] })),
        ...once.map((note) => ({ at: (i + 1) * BAR, bytes: [0x80, note, 0] })),
      ]
    }),
    end,
  ])

  return new Uint8Array([
    ...letters('MThd'), ...bytesOf(6, 4), ...bytesOf(1, 2), ...bytesOf(2, 2), ...bytesOf(BEAT, 2), // two tracks, played together
    ...about, ...played,
  ])
}

/** The song's name, without the signs a computer doesn't allow in one. */
export function midiFileName(title: string): string {
  const name = title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '')
  return `${name || 'Song'}.mid`
}
