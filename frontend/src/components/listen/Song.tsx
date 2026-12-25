/** Song.tsx — the song's name, its chords so far as tiles in their mood's color, the progression they make, and a box to type more */
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { usePhone } from '../../session/usePhone'
import type { HistoryItem, KeyInfo, Numbered, ProgressionName, Simplified } from '../../types'
import { ChordInput } from './ChordInput'
import { chordMood } from './dialLayout'

const MOODS = { home: 'Home', bright: 'Bright', moody: 'Moody', borrowed: 'Borrowed' }

interface Props {
  history: HistoryItem[]
  keyInfo: KeyInfo | null
  progression: Numbered[] // the same chords with their numerals
  name: ProgressionName | null
  selected: number | null
  onSelect: (i: number | null) => void
  onAdd: (text: string) => Promise<Simplified[]>
  onRemove: (i: number) => void
  onClear: () => void
  title: string
  onTitle: (title: string) => void
  saved: boolean // nothing has changed since the last save
  onSave: () => void
}

export function Song({ history, keyInfo, progression, name, selected, onSelect, onAdd, onRemove, onClear, title, onTitle, saved, onSave }: Props) {
  const phone = usePhone()
  const [typing, setTyping] = useState(false) // on a phone the box to type in waits behind a button
  const tiles = useRef<HTMLOListElement>(null)

  // a long song scrolls sideways, and a new chord lands at its end
  useEffect(() => {
    tiles.current?.scrollTo({ left: tiles.current.scrollWidth })
  }, [history.length])

  return (
    <section className="song" aria-label="Your song">
      <form id="song-form" className="song-title" onSubmit={(e) => { e.preventDefault(); onSave() }}>
        <input value={title} onChange={(e) => onTitle(e.target.value)} placeholder="Your song" aria-label="Song name" maxLength={120} autoComplete="off" />
      </form>
      {phone && <button type="button" className="song-type" aria-expanded={typing} onClick={() => setTyping(!typing)}>Type chords</button>}
      <button form="song-form" className={saved ? 'song-save saved' : 'song-save'} disabled={!history.length}>{saved ? 'Saved' : 'Save'}</button>
      <button type="button" className="song-clear" onClick={onClear} disabled={!history.length}>Clear</button>
      <ol className="song-tiles" ref={tiles}>
        {history.length === 0 && <li className="empty">Chords you play, type or pick on the chart land here</li>}
        {history.map((chord, i) => {
          const mood = (keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'
          return (
            <li key={i}>
              <button type="button" className={`song-tile mood-${mood}`} aria-pressed={i === selected} onClick={() => onSelect(i === selected ? null : i)}>
                <span>{progression[i]?.simple}</span>
                <span>{MOODS[mood]}</span>
                <strong style={{ '--letters': chord.name.length } as CSSProperties}>{chord.name}</strong>
              </button>
              {i === selected && <button type="button" className="song-remove" aria-label={`Remove ${chord.name}`} onClick={() => onRemove(i)}>×</button>}
            </li>
          )
        })}
      </ol>
      <div className="song-path">
        {name && <p className="song-name">{name.name}</p>}
        <p>{progression.slice(-4).map((chord) => chord.simple ?? chord.name).join(', ')}</p>
      </div>
      {(!phone || typing) && <ChordInput onAdd={onAdd} autoFocus={phone} />}
    </section>
  )
}
