/** SongRow.tsx — one saved song: press it to open it, or rename or delete it */
import { useState, type FormEvent } from 'react'

import { readKeyName } from '../../session/keyName'
import type { SavedSong } from '../../types'
import { chordMood } from '../listen/dialLayout'

interface Props {
  song: SavedSong
  unsaved: string | null // the song that opening this one would replace
  onOpen: () => void
  onKeep: () => void // go back to the unsaved one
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

export function SongRow({ song, unsaved, onOpen, onKeep, onRename, onDelete }: Props) {
  const [asking, setAsking] = useState<'open' | 'rename' | 'delete' | null>(null)
  const [title, setTitle] = useState('')
  const key = readKeyName(song.key_name)
  const done = () => setAsking(null)

  const rename = (e: FormEvent) => {
    e.preventDefault()
    if (title.trim() && title.trim() !== song.title) onRename(title.trim())
    done()
  }

  return (
    <li className="song-row">
      <div className="song-row-name">
        {asking === 'rename' ? (
          <form onSubmit={rename} onKeyDown={(e) => { if (e.key === 'Escape') done() }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Song name" maxLength={120} autoComplete="off" autoFocus onFocus={(e) => e.target.select()} />
            <button className="song-row-yes">Rename</button>
            <button type="button" onClick={done}>Cancel</button>
          </form>
        ) : (
          // the button reaches over the whole row, see songs.css
          <h2><button type="button" className="song-open" onClick={() => unsaved === null ? onOpen() : setAsking('open')}>{song.title}</button></h2>
        )}
        <p>{[song.key_name, song.capo && song.guitar !== 'piano' ? `Capo ${song.capo}` : null, dayName(song.updated_at)].filter(Boolean).join(', ')}</p>
      </div>

      <ol className="song-row-chords" aria-label="Chords">
        {song.chords.map((chord, i) => <li key={i} className={`mood-${(key && chordMood(chord, key)) ?? 'borrowed'}`}>{chord.name}</li>)}
      </ol>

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
      ) : asking === null && (
        <div className="song-row-actions">
          <button type="button" aria-label={`Rename ${song.title}`} onClick={() => { setTitle(song.title); setAsking('rename') }}>Rename</button>
          <button type="button" aria-label={`Delete ${song.title}`} onClick={() => setAsking('delete')}>Delete</button>
        </div>
      )}
    </li>
  )
}
