/** Songs.tsx — your saved songs, as one sky of constellations or a plain list. Opening one makes it the Listen page's song */
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { deleteSong, getSongs, saveSong } from '../api'
import { midiFile, midiFileName } from '../audio/midiFile'
import { START_BPM } from '../audio/songBeat'
import { useSongPlayer, type PlayableSong } from '../audio/useSongPlayer'
import { LibrarySwitch } from '../components/shared/LibrarySwitch'
import { PhoneTabs } from '../components/shared/PhoneTabs'
import { Settings } from '../components/shared/Settings'
import { SongRow } from '../components/songs/SongRow'
import { useAccount } from '../session/account'
import { strumFinder } from '../session/chordStrum'
import { GUITARS } from '../session/guitars'
import { readKeyName } from '../session/keyName'
import { draftOf, isSavedBy, readDraft, writeDraft } from '../session/songDraft'
import { TUNINGS } from '../session/tunings'
import { useSettings } from '../session/useSettings'
import type { SavedSong } from '../types'
import './listen.css'
import './listen-phone.css'
import './songs.css'

const DOWNLOAD_MS = 60_000 // Safari can still be asking about a file after the click

const NO_CHORDS: SavedSong['chords'] = []

/** The song as it sounds on the Listen page. */
function playable(song: SavedSong | undefined): PlayableSong {
  const instrument = song?.guitar ?? 'acoustic'
  const { frets, maxCapo } = GUITARS[instrument === 'piano' ? 'acoustic' : instrument]
  const capo = instrument === 'piano' ? 0 : Math.min(song?.capo ?? 0, maxCapo)
  return { chords: song?.chords ?? NO_CHORDS, instrument, tuning: TUNINGS[song?.tuning ?? 'standard'], capo, frets, bpm: song?.bpm ?? START_BPM }
}

export default function Songs() {
  const { user } = useAccount()
  const navigate = useNavigate()
  const [songs, setSongs] = useState<SavedSong[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const report = useCallback((err: unknown) => {
    setError(err instanceof TypeError || !(err instanceof Error) ? 'Can’t reach the backend. Check that it is running, then try again.' : err.message)
  }, [])
  const [settings, changeSetting] = useSettings(report)
  const [draft, setDraft] = useState(readDraft)

  // one player for the page, so one song plays at a time. Before the first it has any song, as it won't start without one
  const [playedId, setPlayedId] = useState<number | null>(null)
  const player = useSongPlayer(playable(songs?.find(({ id }) => id === playedId) ?? songs?.[0]), report)
  const playerOf = ({ id }: SavedSong) => {
    const play = () => {
      setPlayedId(id)
      player.play()
    }
    return id === playedId ? { ...player, play } : { playing: false, at: null, play, stop: player.stop }
  }

  const userId = user?.id
  useEffect(() => {
    if (userId === undefined) return
    let stale = false
    getSongs().then((found) => { if (!stale) setSongs(found) }, (err) => { if (!stale) report(err) })
    return () => { stale = true }
  }, [userId, report])

  if (user === undefined) return null
  if (!user) return <Navigate to="/login" state={{ from: '/songs' }} replace />

  const keepDraft = (next: NonNullable<typeof draft>) => {
    writeDraft(next)
    setDraft(next)
  }
  const isOpen = (song: SavedSong) => draft?.id === song.id && draft.owner === user.id
  const unsaved = draft?.chords.length && !isSavedBy(draft, user.id) ? draft.title.trim() || 'Your song' : null

  const open = (song: SavedSong) => {
    writeDraft(draftOf(song, user.id))
    navigate('/listen')
  }

  const saveMidi = async (song: SavedSong) => {
    const { chords, instrument, tuning, capo, frets, bpm } = playable(song)
    const strumOf = strumFinder({ piano: instrument === 'piano', tuning, capo, frets })
    try {
      const strums = await Promise.all(chords.map(strumOf))
      const file = midiFile({
        title: song.title, bpm, key: readKeyName(song.key_name), instrument,
        chords: chords.map(({ name }, i) => ({ name, notes: strums[i].map(({ midi }) => midi) })),
      })
      const url = URL.createObjectURL(new Blob([file], { type: 'audio/midi' }))
      const link = document.createElement('a')
      link.href = url
      link.download = midiFileName(song.title)
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_MS)
      setError(null)
    } catch (err) {
      report(err)
    }
  }

  const rename = async (song: SavedSong, title: string) => {
    try {
      const renamed = await saveSong(song.id, { ...song, title })
      setSongs((now) => now && now.map((other) => other.id === song.id ? renamed : other))
      // the Listen page has it open: it gets the name too, and keeps any change of its own
      if (draft && isOpen(song)) keepDraft(isSavedBy(draft, user.id) ? draftOf(renamed, user.id) : { ...draft, title })
      setError(null)
    } catch (err) {
      report(err)
    }
  }

  const remove = async (song: SavedSong) => {
    try {
      await deleteSong(song.id)
      if (song.id === playedId) player.stop()
      setSongs((now) => now && now.filter((other) => other.id !== song.id))
      // still on the Listen page, but no longer saved
      if (draft && isOpen(song)) keepDraft({ ...draft, id: null, owner: null, saved: null })
      setError(null)
    } catch (err) {
      report(err)
    }
  }

  return (
    <main className="listen songs-page">
      <section className="theory-space">
        <div className="listen-inner">
          <div className="listen-tools"><Settings settings={settings} onChange={changeSetting} onError={report} /></div>
          <LibrarySwitch />
          <header className="songs-header">
            <h1>Your songs</h1>
            <Link to="/listen">Back to Listen</Link>
          </header>

          {error && <p className="alert" role="alert">{error}</p>}
          {songs?.length === 0 && <p className="empty">Nothing saved yet. Add chords on the Listen page, then press Save.</p>}

          {!!songs?.length && (
            <ul className={settings.simple_songs ? 'songs-list' : 'songs-sky'}>
              {songs.map((song) => (
                <SongRow key={song.id} song={song} simple={settings.simple_songs} current={isOpen(song)} player={playerOf(song)} unsaved={isOpen(song) ? null : unsaved} onKeep={() => navigate('/listen')}
                  onOpen={() => isOpen(song) ? navigate('/listen') : open(song)} onMidi={() => saveMidi(song)} onRename={(title) => rename(song, title)} onDelete={() => remove(song)} />
              ))}
            </ul>
          )}
        </div>
      </section>
      <PhoneTabs current="library" shapes={settings.chord_shapes} />
    </main>
  )
}
