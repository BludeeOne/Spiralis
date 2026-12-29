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


// what the theory can be asked, by the names in backend/app/answers.py, and the backend's route for each
const THEORY = {
  heard: ['POST', 'heard'],
  typed_chords: ['POST', 'chords'],
  scale: ['GET', 'scale'],
  style_progressions: ['GET', 'progressions'],
  chord_fingerings: ['GET', 'fingerings'],
  chord_book: ['GET', 'chord-book'],
  chord_keyboards: ['GET', 'keyboards'],
} as const

/** Asks the backend, or in the iPhone app the same Python on the phone. */
async function askTheory<T>(name: keyof typeof THEORY, asked: Record<string, unknown>): Promise<T> {
  if (import.meta.env.MODE === 'app') return (await import('./theory/onPhone')).ask(name, asked) as Promise<T>

  const [method, route] = THEORY[name]
  const res = method === 'POST'
    ? await fetch(`/api/${route}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(asked) })
    : await fetch(`/api/${route}?${new URLSearchParams(asked as Record<string, string>)}`)
  if (res.status === 422) throw new Error(getErrorMessage((await res.json()).detail))
  if (!res.ok) throw new Error(`The backend returned ${res.status}. Check the uvicorn terminal for the traceback.`)
  return res.json()
}

/** Names the chord from the notes heard in a piece of sound or pressed on a keyboard, or null for silence. */
export const nameHeard = (heard: Heard | Pressed | null, history: HistoryItem[], style: Style | null, key: PickedKey | null) =>
  askTheory<AnalyzeResponse>('heard', { ...(heard ?? { chroma: null, pcs: [], bass: null }), history, style, key })

/** Adds typed chords to the history, or puts them in the place of one of its chords. The error says which chord can't be read. */
export const addTyped = (text: string, history: HistoryItem[], style: Style | null, key: PickedKey | null, replace?: number) =>
  askTheory<TypedResponse>('typed_chords', { text, history, style, key, replace })

export const getScale = (root: number, mode: string) => askTheory<ScaleResponse>('scale', { root, mode })

/** The progressions of a style, as chords in a key. */
export const getProgressions = async (style: Style, tonic: number, mode: string) =>
  (await askTheory<{ progressions: Suggestion[][] }>('style_progressions', { style, tonic, mode })).progressions

/** The ways to finger a chord, the best one first. */
export const getShapes = async (root: number, suffix: string, tuning: TuningName) =>
  (await askTheory<{ shapes: ChordShape[] }>('chord_fingerings', { root, suffix, tuning })).shapes

/** Every chord with the ways to finger it. */
export const getChordBook = async (tuning: TuningName) => (await askTheory<{ chords: BookEntry[] }>('chord_book', { tuning })).chords

/** The ways to play a chord on the piano, from one easy hand to both. */
export const getKeyShapes = async (root: number, suffix: string) =>
  (await askTheory<{ shapes: KeyShape[] }>('chord_keyboards', { root, suffix })).shapes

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
