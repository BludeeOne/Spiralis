/** SongStars.tsx — a saved song's constellation: a star for each of its chords, joined where the song goes from one to another */
import { useId } from 'react'

import type { KeyInfo, SavedSong } from '../../types'
import { star } from '../listen/star'
import { songSky } from './songSky'

const STAR = star(.17)

interface Props {
  song: SavedSong
  songKey: KeyInfo | null
  at: number | null // the chord sounding now, while the song plays
}

export function SongStars({ song, songKey, at }: Props) {
  const halo = useId()
  const { stars, lines, view, starOf } = songSky(song, songKey)
  if (!view) return null

  return (
    <svg className="song-stars" viewBox={view.map((n) => n.toFixed(1)).join(' ')} role="img" aria-label={`Chords: ${stars.map(({ label }) => label).join(', ')}`}>
      {lines.map((line, i) => <line key={i} {...line} />)}
      {stars.map(({ id, label, mood, x, y, size }) => (
        <g key={id} className={at !== null && starOf[at] === id ? 'sounding' : `mood-${mood ?? 'borrowed'}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          <radialGradient id={`${halo}${id}`}>
            <stop stopOpacity=".3" />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
          <g className="song-stars-glow">
            <circle r={size * 2.3} fill={`url(#${halo}${id})`} />
            <path d={STAR} transform={`scale(${size})`} />
          </g>
          <text y={size + 17}>{label}</text>
        </g>
      ))}
    </svg>
  )
}
