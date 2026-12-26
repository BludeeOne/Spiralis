/** useSong.ts — the song's name, saving it to your account, and keeping it in this tab until then */
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { saveSong } from '../api'
import { useAccount } from './account'
import { fingerprint, isSavedBy, writeDraft, type SongContent, type SongDraft } from './songDraft'

export function useSong(draft: SongDraft | null, playing: Omit<SongContent, 'title'>, keyName: string | null) {
  const { user } = useAccount()
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()

  const [title, setTitle] = useState(draft?.title ?? '')
  const [stored, setStored] = useState({ id: draft?.id ?? null, owner: draft?.owner ?? null, saved: draft?.saved ?? null })
  const busy = useRef(false)
  const song = useRef(0) // counts up with each new song, so a save that lands late can tell

  const { chords, style, guitar, capo, tuning, picked_key, bpm } = playing
  const content = { title, chords, style, guitar, capo, tuning, picked_key, bpm }
  const now = fingerprint(content)

  useEffect(() => {
    writeDraft({ title, chords, style, guitar, capo, tuning, picked_key, bpm, ...stored })
  }, [title, chords, style, guitar, capo, tuning, picked_key, bpm, stored])

  // someone else signing in on this browser gets their own copy
  const isOwn = !!user && stored.owner === user.id
  const isSaved = !!user && isSavedBy({ ...content, ...stored }, user.id)

  const save = async () => {
    if (!user) {
      navigate('/login', { state: { from: pathname + hash } })
      return
    }
    if (busy.current || isSaved || !chords.length) return
    busy.current = true
    const saving = song.current

    try {
      const { id } = await saveSong(isOwn ? stored.id : null, { ...content, key_name: keyName })
      if (saving === song.current) setStored({ id, owner: user.id, saved: now })
    } finally {
      busy.current = false
    }
  }

  const clear = () => {
    song.current += 1
    setTitle('')
    setStored({ id: null, owner: null, saved: null })
  }

  return { title, setTitle, isSaved, save, clear }
}
