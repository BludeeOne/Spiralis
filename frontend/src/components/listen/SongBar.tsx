/** SongBar.tsx — while the song plays: which chord it is on, and how fast it goes */
import { useEffect, useRef } from 'react'

import { MAX_BPM, MIN_BPM, stepBpm } from '../../audio/songBeat'
import type { SongPlayer } from '../../audio/useSongPlayer'
import type { HistoryItem, KeyInfo } from '../../types'
import { chordMood } from './dialLayout'
import { PlayButton } from './PlayButton'

interface Props {
  chords: HistoryItem[]
  keyInfo: KeyInfo | null
  player: SongPlayer
  bpm: number
  onBpm: (bpm: number) => void
}

export function SongBar({ chords, keyInfo, player, bpm, onBpm }: Props) {
  const list = useRef<HTMLOListElement>(null)
  const { at } = player

  // a long song scrolls along, with the chord that sounds in the middle
  useEffect(() => {
    const row = list.current
    const chord = at === null ? null : row?.children[at]
    if (!row || !(chord instanceof HTMLElement)) return
    const offset = chord.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollBy({ left: offset - (row.clientWidth - chord.clientWidth) / 2, behavior: 'smooth' })
  }, [at])

  return (
    <section className="song-bar" aria-label="Song playing">
      <PlayButton player={player} />
      <ol ref={list}>
        {chords.map((chord, i) => (
          <li key={i} className={`mood-${(keyInfo && chordMood(chord, keyInfo)) ?? 'borrowed'}`} aria-current={i === at ? 'true' : undefined}>{chord.name}</li>
        ))}
      </ol>
      <div className="song-speed">
        <button type="button" onClick={() => onBpm(stepBpm(bpm, -1))} disabled={bpm <= MIN_BPM} aria-label="Slower">−</button>
        <output>{bpm} <small>BPM</small></output>
        <button type="button" onClick={() => onBpm(stepBpm(bpm, 1))} disabled={bpm >= MAX_BPM} aria-label="Faster">+</button>
      </div>
    </section>
  )
}
