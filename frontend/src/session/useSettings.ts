/**
 * useSettings.ts — the choices from the settings sheet. The browser remembers
 * them for the next visit, and once you sign in your account does too
 */
import { useEffect, useRef, useState } from 'react'

import { getSettings, saveSettings } from '../api'
import type { Settings } from '../types'
import { useAccount } from './account'

const NAMES = ['chord_shapes', 'simple_guitar', 'simple_songs', 'left_handed'] as const
const storageKey = (name: string) => name.replace('_', '-')

function readBrowser(): Settings {
  const settings: Settings = { chord_shapes: false, simple_guitar: false, simple_songs: false, left_handed: false }
  try {
    for (const name of NAMES) settings[name] = localStorage.getItem(storageKey(name)) === 'on'
  } catch {
    // the browser may not allow saving
  }
  return settings
}

/** onError has to stay the same function between renders. */
export function useSettings(onError: (err: unknown) => void) {
  const { user } = useAccount()
  const [settings, setSettings] = useState(readBrowser)
  const latest = useRef(settings)
  const touched = useRef(false) // a choice made here is newer than what the account answers
  const lastSave = useRef<Promise<unknown>>(Promise.resolve())

  const keep = (next: Settings) => {
    latest.current = next
    setSettings(next)
    try {
      for (const name of NAMES) localStorage.setItem(storageKey(name), next[name] ? 'on' : 'off')
    } catch {
      // the choice still holds until the page closes
    }
  }

  const userId = user?.id
  useEffect(() => {
    if (userId === undefined) return
    let stale = false

    getSettings().then((saved) => {
      if (stale) return
      if (saved && !touched.current) keep(saved)
      else return saveSettings(latest.current)
    }).catch(onError)

    return () => { stale = true }
  }, [userId, onError])

  const change = (name: keyof Settings, on: boolean) => {
    touched.current = true
    const next = { ...latest.current, [name]: on }
    keep(next)
    // one after the other, so the last choice is the one that stays
    if (user) lastSave.current = lastSave.current.then(() => saveSettings(next)).catch(onError)
  }

  return [settings, change] as const
}
