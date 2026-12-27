/** SongRow.tsx — one saved song, as a constellation or, simplified, as a row of the list.
    Press the row to open it. The constellation first shows what you can do with it, to keep the sky clear */
import { useRef, useState, type FormEvent } from 'react'

import type { SongPlayer } from '../../audio/useSongPlayer'
import { readKeyName } from '../../session/keyName'
import { TUNINGS } from '../../session/tunings'
import { useDismiss } from '../../session/useDismiss'
import type { SavedSong } from '../../types'
import { chordMood } from '../listen/dialLayout'
import { PlayButton } from '../listen/PlayButton'
import { SongStars } from './SongStars'

interface Props {
  song: SavedSong
  simple: boolean
  current: boolean // it's the one on the Listen page
  player: Pick<SongPlayer, 'playing' | 'at' | 'play' | 'stop'> // of this song alone
  unsaved: string | null // the song that opening this one would replace
  onOpen: () => void
  onKeep: () => void // go back to the unsaved one
  onMidi: () => void // saves it as a MIDI file
  onRename: (title: string) => void
  onDelete: () => void
}

function dayName(iso: string) {
  const day = new Date(iso)
  const daysAgo = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(day).setHours(0, 0, 0, 0)) / 864e5)
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  const year = day.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year })
}

export function SongRow({ song, simple, current, player, unsaved, onOpen, onKeep, onMidi, onRename, onDelete }: Props) {
  const [asking, setAsking] = useState<'pick' | 'open' | 'rename' | 'delete' | null>(null)
  const [title, setTitle] = useState('')
  const key = readKeyName(song.key_name)
  const done = () => setAsking(null)

  const row = useRef<HTMLLIElement>(null)
  useDismiss(!simple && asking !== null, done, row)
  const open = () => unsaved === null ? onOpen() : setAsking('open')

  const rename = (e: FormEvent) => {
    e.preventDefault()
    if (title.trim() && title.trim() !== song.title) onRename(title.trim())
    done()
  }

  return (
    <li ref={row} className={`saved-song ${simple ? 'song-row' : 'song-star'}${current ? ' current' : ''}`}>
      <div className="song-row-name">
        {asking === 'rename' ? (
          <form onSubmit={rename} onKeyDown={(e) => { if (e.key === 'Escape') done() }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Song name" maxLength={120} autoComplete="off" autoFocus onFocus={(e) => e.target.select()} />
            <button className="song-row-yes">Rename</button>
            <button type="button" onClick={done}>Cancel</button>
          </form>
        ) : (
          // the button reaches over the whole song, see songs.css
          <h2><button type="button" className="song-open" aria-expanded={simple ? undefined : asking !== null} onClick={simple ? open : () => setAsking(asking ? null : 'pick')}>{song.title}</button></h2>
        )}
        <p>{[song.key_name, song.tuning !== 'standard' && song.guitar !== 'piano' ? TUNINGS[song.tuning].label : null, song.capo && song.guitar !== 'piano' ? `Capo ${song.capo}` : null, current ? 'Open now' : dayName(song.updated_at)].filter(Boolean).join(', ')}</p>
      </div>

      {simple ? (
        <ol className="song-row-chords" aria-label="Chords">
          {song.chords.map((chord, i) => (
            <li key={i} className={player.at === i ? 'sounding' : `mood-${(key && chordMood(chord, key)) ?? 'borrowed'}`}>{chord.name}</li>
          ))}
        </ol>
      ) : <SongStars song={song} songKey={key} at={player.at} />}

      {asking === 'open' ? (
        <div className="song-row-ask" role="alert">
          <p>{unsaved} isn’t saved. Opening this song replaces it.</p>
          <button type="button" className="song-row-yes" onClick={onKeep}>Go back to it</button>
          <button type="button" onClick={onOpen}>Open anyway</button>
          <button type="button" onClick={done}>Cancel</button>
        </div>
      ) : asking === 'delete' ? (
        <div className="song-row-ask" role="alert">
          <p>Delete {song.title}? It can’t be brought back.</p>
          <button type="button" className="song-row-yes" onClick={onDelete}>Delete</button>
          <button type="button" onClick={done}>Keep it</button>
        </div>
      ) : asking !== 'rename' && (simple || asking === 'pick' || player.playing) && (
        <div className="song-row-actions">
          <PlayButton player={player} title={song.title} />
          {!simple && <button type="button" className="song-row-yes" aria-label={`Open ${song.title}`} onClick={open}>Open</button>}
          <button type="button" aria-label={`MIDI file of ${song.title}`} onClick={onMidi}>MIDI<span> file</span></button>
          <button type="button" aria-label={`Rename ${song.title}`} onClick={() => { setTitle(song.title); setAsking('rename') }}>Rename</button>
          <button type="button" aria-label={`Delete ${song.title}`} onClick={() => setAsking('delete')}>Delete</button>
        </div>
      )}
    </li>
  )
}
