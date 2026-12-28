/**
 * api.ts — every request to the backend. The Vite dev server proxies /api to FastAPI on :8000.
 */
import type { Heard } from './audio/chroma'
import type { Pressed } from './audio/struckChord'
import type { PickedKey } from './session/keyPick'
import type { SongContent } from './session/songDraft'
import type { Style } from './session/styles'
import type { TuningName } from './session/tunings'
import type { AnalyzeResponse, BookEntry, ChordShape, HistoryItem, KeyShape, SavedSong, ScaleResponse, Settings, Suggestion, TypedResponse, User } from './types'

//turns a FastAPI error into a sentence, for login and chords
function getErrorMessage(detail: unknown): string {
    if (typeof detail === 'string') return detail

    if (Array.isArray(detail)) {
        return detail.map((err: { loc?: (string | number)[]; msg: string }) => {
            const field = err.loc?.at(-1)
            const message = err.msg.replace('Value error, ', '')

            if (field === 'password') return `Password: ${message}`
            if (field === 'username') return `Username: ${message}`
            if (field === 'email') return `Email: ${message}`

            return message
        }).join('. ')
    }

    return 'Something went wrong. Please try again.'
}


/** Names the chord from the notes heard in a piece of sound or pressed on a keyboard, or null for silence. */
export async function nameHeard(heard: Heard | Pressed | null, history: HistoryItem[], style: Style | null, key: PickedKey | null): Promise<AnalyzeResponse> {
  const res = await fetch('/api/heard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...(heard ?? { chroma: null, pcs: [], bass: null }), history, style, key }),
  })
  if (res.status === 422) throw new Error(getErrorMessage((await res.json()).detail))
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return res.json()
}

/** Adds typed chords to the history, or puts them in the place of one of its chords. The error says which chord can't be read. */
export async function addTyped(text: string, history: HistoryItem[], style: Style | null, key: PickedKey | null, replace?: number): Promise<TypedResponse> {
  const res = await fetch('/api/chords', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, history, style, key, replace }),
  })
  if (res.status === 422) throw new Error(getErrorMessage((await res.json()).detail))
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return res.json()
}

export async function getScale(root: number, mode: string): Promise<ScaleResponse> {
  const res = await fetch(`/api/scale?root=${root}&mode=${mode}`)
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return res.json()
}

/** The progressions of a style, as chords in a key. */
export async function getProgressions(style: Style, tonic: number, mode: string): Promise<Suggestion[][]> {
  const res = await fetch(`/api/progressions?style=${style}&tonic=${tonic}&mode=${mode}`)
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return (await res.json()).progressions
}

/** The ways to finger a chord, the best one first. */
export async function getShapes(root: number, suffix: string, tuning: TuningName): Promise<ChordShape[]> {
  const res = await fetch(`/api/fingerings?root=${root}&suffix=${encodeURIComponent(suffix)}&tuning=${tuning}`)
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return (await res.json()).shapes
}

/** Every chord with the ways to finger it. */
export async function getChordBook(tuning: TuningName): Promise<BookEntry[]> {
  const res = await fetch(`/api/chord-book?tuning=${tuning}`)
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return (await res.json()).chords
}

/** The ways to play a chord on the piano, from one easy hand to both. */
export async function getKeyShapes(root: number, suffix: string): Promise<KeyShape[]> {
  const res = await fetch(`/api/keyboards?root=${root}&suffix=${encodeURIComponent(suffix)}`)
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return (await res.json()).shapes
}

/** The account's songs, the last changed first. */
export async function getSongs(): Promise<SavedSong[]> {
    const res = await fetch('/api/songs')
    if (!res.ok) throw new Error('Could not load your songs. Refresh the page to try again.')
    return res.json()
}

export async function deleteSong(id: number): Promise<void> {
    const res = await fetch(`/api/songs/${id}`, { method: 'DELETE' })
    // 404: another device already deleted it
    if (!res.ok && res.status !== 404) throw new Error('Could not delete the song. Please try again.')
}

/** Saves the song and returns it: over the one with this id, or as a new one. */
export async function saveSong(id: number | null, song: SongContent & { key_name: string | null }): Promise<SavedSong> {
    const send = (method: string, path: string) => fetch(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(song),
    })

    let res = id === null ? null : await send('PUT', `/api/songs/${id}`)
    // it was deleted on another device
    if (!res || res.status === 404) res = await send('POST', '/api/songs')

    if (res.status === 401) throw new Error('You are no longer signed in. Refresh the page, then sign in to save. Your song will still be here.')
    if (!res.ok) throw new Error('Could not save your song. Please try again.')
    return res.json()
}

/** The account's saved choices, or null before the first save. */
export async function getSettings(): Promise<Settings | null> {
    const res = await fetch('/api/settings')
    if (!res.ok) throw new Error('Could not load your settings.')
    return res.json()
}

export async function saveSettings(settings: Settings): Promise<void> {
    const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
    })
    if (!res.ok) throw new Error('Could not save your settings to your account.')
}

/** Who is signed in, or null. */
export async function getMe(): Promise<User | null> {
    const res = await fetch('/api/auth/me')
    return res.ok ? res.json() : null
}

export async function logout(): Promise<void> {
    const res = await fetch('/api/auth/logout', { method: 'POST' })
    if (!res.ok) throw new Error('Could not sign out. Please try again.')
}

export async function login(login: string, password: string): Promise<User> {
    const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ login, password })
    })

    if (!res.ok) {
    const data = await res.json()
    throw new Error(getErrorMessage(data.detail))
  }

    return res.json()
}

/** Changes the password. Every other device is signed out. */
export async function changePassword(current: string, next: string): Promise<void> {
    const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_password: current, new_password: next }),
    })
    if (res.status === 401) throw new Error('You are no longer signed in. Refresh the page, then sign in to change your password.')
    if ([400, 422, 429].includes(res.status)) throw new Error(getErrorMessage((await res.json()).detail))
    if (!res.ok) throw new Error('Could not change your password. Please try again.')
}

export async function signup(username: string, email: string, password: string): Promise<User> {
    const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, email, password })
    })

    if (!res.ok) {
        const data = await res.json()
        const msg = typeof data.detail === 'string'
            ? data.detail
            : data.detail?.[0]?.msg?.replace('Value error, ', '') ?? 'Check your details and try again'
        throw new Error(msg)
      }

    return res.json()
}
