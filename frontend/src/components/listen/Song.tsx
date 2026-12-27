/** Song.tsx — the song's name, its chords so far as tiles in their mood's color, the progression they make, and a box to type more */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

import type { SongPlayer } from '../../audio/useSongPlayer'
import { useDismiss } from '../../session/useDismiss'
import type { HistoryItem, KeyInfo, Numbered, ProgressionName, Simplified } from '../../types'
import { ChordFix } from './ChordFix'
import { ChordInput } from './ChordInput'
import { chordMood } from './dialLayout'
import { PlayButton } from './PlayButton'

const MOODS = { home: 'Home', bright: 'Bright', moody: 'Moody', borrowed: 'Borrowed' }

interface Props {
  history: HistoryItem[]
  keyInfo: KeyInfo | null
  progression: Numbered[] // the same chords with their numerals
  name: ProgressionName | null
  selected: number | null
  player?: SongPlayer // left out on a phone, where Play is on the page itself
  onSelect: (i: number | null) => void
  onAdd: (text: string) => Promise<Simplified[]>
  onSwap: (i: number, guess: HistoryItem) => void
  onReplace: (i: number, text: string) => Promise<Simplified[]>
  onRemove: (i: number) => void
  onClear: () => void
  title: string
  onTitle: (title: string) => void
  saved: boolean // nothing has changed since the last save
  onSave: () => void
}

export function Song({ history, keyInfo, progression, name, selected, player, onSelect, onAdd, onSwap, onReplace, onRemove, onClear, title, onTitle, saved, onSave }: Props) {
  const tiles = useRef<HTMLOListElement>(null)
  const fix = useRef<HTMLDivElement>(null)
  const [fixOpen, setFixOpen] = useState(false)
  const fixing = fixOpen && selected !== null ? history[selected] : undefined

  // the chord stays selected, so its fingering is still there to try
  const closeFix = () => {
    if (selected !== null && fix.current?.contains(document.activeElement)) tileAt(selected)?.focus()
    setFixOpen(false)
  }
  useDismiss(fixing !== undefined, closeFix, fix, tiles)

  const tileAt = (i: number) => tiles.current?.children[i]?.querySelector<HTMLElement>('.song-tile')

  const press = (i: number) => {
    const close = i === selected && fixOpen
    onSelect(close ? null : i)
    setFixOpen(!close)
  }

  const replace = async (i: number, text: string) => {
    const simplified = await onReplace(i, text)
    if (!simplified.length) closeFix() // or it stays, to say what the chord is read as
    return simplified
  }

  // a long song scrolls sideways, and a new chord lands at its end
  const length = useRef(0)
  useEffect(() => {
    if (history.length > length.current && !fixing) tiles.current?.scrollTo({ left: tiles.current.scrollWidth })
    length.current = history.length
  }, [history.length, fixing])

  // under its chord, but never past the song's own edges
  const placeFix = () => {
    const panel = fix.current
    const tile = selected === null ? null : tileAt(selected)
    if (!panel || !tile || !tiles.current) return
    const middle = tile.getBoundingClientRect().left + tile.offsetWidth / 2 - tiles.current.parentElement!.getBoundingClientRect().left
    const left = Math.max(0, Math.min(middle - 60, tiles.current.parentElement!.clientWidth - panel.offsetWidth))
    panel.style.top = `${tiles.current.offsetTop + tiles.current.offsetHeight + 8}px`
    panel.style.left = `${left}px`
    panel.style.setProperty('--arrow', `${Math.max(14, Math.min(middle - left, panel.offsetWidth - 14))}px`)
  }
  useLayoutEffect(placeFix)
  useEffect(() => {
    window.addEventListener('resize', placeFix)
    return () => window.removeEventListener('resize', placeFix)
  })

  return (
    <section className="song" aria-label="Your song">
      <form id="song-form" className="song-title" onSubmit={(e) => { e.preventDefault(); onSave() }}>
        <input value={title} onChange={(e) => onTitle(e.target.value)} placeholder="Your song" aria-label="Song name" maxLength={120} autoComplete="off" />
      </form>
      {player && history.length > 0 && <PlayButton player={player} />}
      <button form="song-form" className={saved ? 'song-save saved' : 'song-save'} disabled={!history.length}>{saved ? 'Saved' : 'Save'}</button>
      <button type="button" className="song-clear" onClick={onClear} disabled={!history.length}>Clear</button>
      <ol className="song-tiles" ref={tiles} onScroll={placeFix}>
        {history.length === 0 && <li className="empty">Chords you play, type or pick land here</li>}
        {history.map((chord, i) => {
          const mood = (keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'
          return (
            <li key={i}>
              <button type="button" className={`song-tile mood-${mood}${i === player?.at ? ' sounding' : ''}`} aria-pressed={i === selected} aria-expanded={i === selected && fixOpen} onClick={() => press(i)}>
                <span>{progression[i]?.simple}</span>
                <span>{MOODS[mood]}</span>
                <strong style={{ '--letters': chord.name.length } as CSSProperties}>{chord.name}</strong>
                <svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2l8 8 8-8" /></svg>
              </button>
            </li>
          )
        })}
      </ol>
      {fixing && selected !== null && (
        <ChordFix key={selected} panel={fix} chord={fixing} keyInfo={keyInfo}
          onSwap={(guess) => { closeFix(); onSwap(selected, guess) }} onType={(text) => replace(selected, text)}
          onRemove={() => { closeFix(); onRemove(selected) }} />
      )}
      <div className="song-path">
        {name && <p className="song-name">{name.name}</p>}
        <p>{progression.slice(-4).map((chord) => chord.simple ?? chord.name).join(', ')}</p>
      </div>
      <ChordInput onAdd={onAdd} />
    </section>
  )
}
