/**
 * songDraft.ts — the song on the Listen page, kept in this tab. It is still
 * there after a refresh, a look at another page or the trip to sign in
 */
import type { HistoryItem, SavedSong } from '../types'
import type { Instrument } from './guitars'
import type { PickedKey } from './keyPick'
import type { Style } from './styles'
import type { TuningName } from './tunings'

export interface SongContent {
  title: string
  chords: HistoryItem[]
  style: Style | null
  guitar: Instrument
  capo: number
  tuning: TuningName
  picked_key: PickedKey | null // null finds the key from the chords
  bpm: number | null // null plays at the usual speed
}

export interface SongDraft extends SongContent {
  id: number | null // its place among the saved songs
  owner: number | null // the account it is saved in
  saved: string | null // what it looked like when it was last saved, see fingerprint()
}

const STORAGE_KEY = 'song-draft'

export const MAX_SONG_CHORDS = 1000 // the same as in backend/app/schemas.py

/** Two songs with the same fingerprint have nothing to save between them. */
export const fingerprint = ({ title, chords, style, guitar, capo, tuning, picked_key, bpm }: SongContent) =>
  JSON.stringify([title.trim(), chords.map(({ name }) => name), style, guitar, capo, tuning, picked_key && [picked_key.tonic, picked_key.mode], bpm])

/** Whether this account already has the song as it is now. */
export const isSavedBy = (draft: SongDraft, userId: number) => draft.owner === userId && draft.saved === fingerprint(draft)

/** A saved song, ready for the Listen page. */
export function draftOf({ id, title, chords, style, guitar, capo, tuning, picked_key, bpm }: SavedSong, userId: number): SongDraft {
  const content = { title, chords, style, guitar, capo, tuning, picked_key, bpm }
  return { ...content, id, owner: userId, saved: fingerprint(content) }
}

/** What was kept, or null if it isn't a song. */
export function parseDraft(text: string | null): SongDraft | null {
  try {
    const draft = JSON.parse(text ?? 'null')
    return Array.isArray(draft?.chords) ? draft : null
  } catch {
    return null
  }
}

export function readDraft(): SongDraft | null {
  try {
    return parseDraft(sessionStorage.getItem(STORAGE_KEY))
  } catch {
    return null // the browser may not allow saving
  }
}

export function writeDraft(draft: SongDraft) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // the song still holds until the page closes
  }
}

const NEW_SONG: SongDraft = { id: null, owner: null, saved: null, title: '', chords: [], style: null, guitar: 'acoustic', capo: 0, tuning: 'standard', picked_key: null, bpm: null }

/** The song with one more chord at its end, or null if it's full. Without a song, the chord starts one. */
export function withChord(draft: SongDraft | null, { name, pcs, root, suffix }: HistoryItem): SongDraft | null {
  const song = draft ?? NEW_SONG
  return song.chords.length < MAX_SONG_CHORDS ? { ...song, chords: [...song.chords, { name, pcs, root, suffix }] } : null
}

/** Adds a chord from a page other than Listen, which finds it there when it opens. False if the song is full. */
export function addToDraft(chord: HistoryItem): boolean {
  const song = withChord(readDraft(), chord)
  if (song) writeDraft(song)
  return song !== null
}
