/** Constellation.tsx — the map of chords: every chord a star, and the key's seven a constellation.
    Lines run from the current chord to the ones to try next. Click a star to add its chord to the song.
    The simplified sky has plain dots, and nothing in it moves */

import { useRef } from 'react'

import { useOnScreen } from '../../session/useOnScreen'
import type { HistoryItem, KeyInfo, Suggestion } from '../../types'
import { chordId, keyStep, type DialChord } from './dialLayout'
import { SKY, skyChords, skyThreads, skyView } from './skyLayout'
import { star } from './star'
import { useDialTravel } from './useDialTravel'

const STAR = star(.17)
const REACH = 27 // a tap near the star counts, too

// small stars that turn along, so that zooming feels like moving through them
const DUST = [1.1, 1.8, 2.8].map((size, i) => ({
  size,
  d: Array.from({ length: [130, 70, 20][i] }, (_, n) => {
    const a = (n * 137.5 + i * 50) * Math.PI / 180, r = 640 * Math.sqrt((n + .5) / [130, 70, 20][i]) // spread evenly
    return `M${(r * Math.cos(a) + 23 * Math.sin(n * 7)).toFixed(0)} ${(r * Math.sin(a) + 23 * Math.cos(n * 5)).toFixed(0)}h0`
  }).join(''),
}))

/** The line between two stars, with room left around each. Null when they are too close for one. */
function between(a: DialChord, b: DialChord, gap: number) {
  const x = b.x - a.x, y = b.y - a.y, length = Math.hypot(x, y)
  if (length < 2 * gap) return null
  const [stepX, stepY] = [x / length * gap, y / length * gap]
  return { x1: a.x + stepX, y1: a.y + stepY, x2: b.x - stepX, y2: b.y - stepY }
}

interface Props {
  keyInfo: KeyInfo | null
  song: HistoryItem[]
  selected: number | null // null follows the last chord
  suggestions: Suggestion[]
  simple: boolean
  onAdd: (name: string) => void
}

export function Constellation({ keyInfo, song, selected, suggestions, simple, onAdd }: Props) {
  const section = useRef<HTMLElement>(null)
  const seen = useOnScreen(section)
  const place = useDialTravel(keyInfo && keyStep(keyInfo), simple)
  const { turn, zoom, middle } = skyView(place)

  const idOf = (chord: HistoryItem | Suggestion | undefined) => keyInfo && chord ? chordId(chord, keyInfo) : null
  const nowId = idOf(song[selected ?? song.length - 1])
  const nextIds = suggestions.map(idOf)

  const chords = skyChords(keyInfo, place, [nowId, ...nextIds])
  const find = (id: string | null) => chords.find((c) => c.id === id)
  const now = find(nowId)
  const next = chords.filter((c) => c !== now && nextIds.includes(c.id))
  const isGuest = (c: DialChord) => keyInfo && !c.mood && (c === now || next.includes(c))
  const inSight = (c: DialChord) => Math.abs(c.x) < SKY.width / 2 && Math.abs(c.y) < SKY.height / 2 + 20

  return (
    <section ref={section} className={`sky${keyInfo ? ' zoomed' : ''}${seen ? '' : ' still'}`} aria-label="Chords by key">
      <svg viewBox={`${-SKY.width / 2} ${-SKY.height / 2} ${SKY.width} ${SKY.height}`}>
        <defs>
          {['now', 'home', 'bright', 'moody', 'borrowed'].map((name) => (
            <radialGradient key={name} id={`sky-halo-${name}`} className={`sky-glow mood-${name}`}>
              <stop stopColor="currentColor" stopOpacity=".6" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <g className="sky-dust" transform={`translate(0 ${(-middle * zoom).toFixed(1)}) rotate(${turn.toFixed(2)}) scale(${zoom.toFixed(3)})`}>
          {DUST.map(({ size, d }) => <path key={size} d={d} strokeWidth={size} />)}
        </g>

        {skyThreads(keyInfo).map(({ from, to, lit }) => {
          const a = find(from), b = find(to)
          const line = a && b && !isGuest(a) && !isGuest(b) && between(a, b, 13)
          return line && <line key={`${from} ${to}`} className={lit ? 'sky-thread lit' : 'sky-thread'} {...line} />
        })}

        {/* bright where it leaves the current chord, fading on its way to the next */}
        {now && next.map((c) => {
          const line = between(now, c, 17)
          return line && (
            <g key={`${now.id} ${c.id}`} className={`sky-way mood-${c.mood ?? 'borrowed'}`}>
              <linearGradient id={`way-${c.id}`} gradientUnits="userSpaceOnUse" {...line}>
                <stop stopColor="#5cf0a5" />
                <stop offset=".45" stopColor="currentColor" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".25" />
              </linearGradient>
              <line {...line} stroke={`url(#way-${c.id})`} />
              {!simple && <line className="sky-glint" pathLength="1" {...line} />}
            </g>
          )
        })}

        {chords.map((c) => {
          const role = c === now ? 'now' : next.includes(c) ? 'next' : c.lit ? 'lit' : keyInfo ? 'far' : 'all'
          return (
            <g key={c.id} className={`sky-chord ${role} mood-${c.mood ?? 'borrowed'}`} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`}
              role="button" tabIndex={inSight(c) ? 0 : -1} aria-label={`Add ${c.add}`} aria-current={role === 'now' || undefined}
              onClick={() => onAdd(c.add)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault() // a space would scroll the page
                onAdd(c.add)
              }}>
              <circle className="sky-reach" r={REACH} cy={8} />
              {!simple && <circle className="sky-halo" r={1} fill={`url(#sky-halo-${role === 'now' ? 'now' : c.mood ?? 'borrowed'})`} />}
              {simple ? <circle className="sky-star" r=".42" /> : <path className="sky-star" d={STAR} />}
              <text>{c.label}</text>
            </g>
          )
        })}
      </svg>
    </section>
  )
}
