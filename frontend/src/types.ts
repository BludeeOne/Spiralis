/**
 * types.ts — TypeScript mirror of backend/app/schemas.py.
 * Change a field there -> change it here, or the panels silently show blanks.
 */
import type { Instrument } from './session/guitars'
import type { PickedKey } from './session/keyPick'
import type { Style } from './session/styles'
import type { TuningName } from './session/tunings'

export type PitchClass = number

export interface HistoryItem {
  name: string
  pcs: PitchClass[]
  root: PitchClass
  suffix: string // "m7", empty for a major chord
  guesses?: HistoryItem[] // what a heard chord could have been instead, the likeliest first
}

export interface ChordInfo {
  name: string
  root: PitchClass
  suffix: string
  pcs: PitchClass[]
}

// one way to finger a chord, low E string first
export interface ChordShape {
  frets: (number | null)[] // null is a string that isn't played
  fingers: number[] // 1 index to 4 pinky, 0 for none
}

// a chord of the chord book, as the server sends it
export interface BookEntry {
  root: PitchClass
  suffix: string
  pcs: PitchClass[]
  shapes: ChordShape[]
  keys: KeyShape[]
}

// one way to play a chord on the piano, low notes first
export interface KeyShape {
  left: KeyNote[] // empty when the right hand plays it alone
  right: KeyNote[]
}

export interface KeyNote {
  midi: number // middle C is 60
  finger: number // 1 thumb to 5 little finger
}

export interface StringPositions {
  string: number //key "string" strings are 0-5
  frets: number[] //list of numbers
}

export interface ScaleResponse {
  root: PitchClass
  mode: string
  pcs: PitchClass[]
  strings: StringPositions[]
}

export interface KeyInfo {
  name: string // "C major"
  relative: string | null // "A minor"
  tonic: number
  mode: string
}

export interface Numbered {
  name: string // "G7"
  numeral: string | null // full notation, "V7"
  simple: string | null // plain "V", null when the root is outside the key
}

// what the last chords are known as
export interface ProgressionName {
  name: string // "Pop"
  mood: string // "uplifting and familiar"
}

// a Try next chord, or one in a style's progression
export interface Suggestion extends Numbered {
  root: PitchClass
  suffix: string
}


export interface User {
  id: number
  username: string
  email: string
  created_at: string
}

// a song in the account, as the server sends it
export interface SavedSong {
  id: number
  title: string
  chords: HistoryItem[]
  key_name: string | null
  style: Style | null
  guitar: Instrument
  capo: number
  tuning: TuningName
  picked_key: PickedKey | null // null when Spiralis found the key
  bpm: number | null // null until you set or strum a speed
  updated_at: string
}

// the choices an account remembers
export interface Settings {
  chord_shapes: boolean // all of a chord's fingerings instead of the star chart
  left_handed: boolean
  simple_guitar: boolean
  simple_songs: boolean // a list instead of the constellations
}

export interface AnalyzeResponse {
  notes: string[] // spelled names of what's sounding now
  pcs: PitchClass[]
  chord: ChordInfo | null
  key: KeyInfo | null
  history: HistoryItem[] // server-normalized history incl. current chord
  progression: Numbered[] // aligned 1:1 with history
  progression_name: ProgressionName | null
  suggestions: Suggestion[]
  scales: string[]
  pending: string[] // theory_bridge functions not implemented yet
}

// a typed chord read as the nearest one the engine knows, D/F# as D
export interface Simplified {
  typed: string
  name: string
}

export interface TypedResponse extends AnalyzeResponse {
  simplified: Simplified[]
}
