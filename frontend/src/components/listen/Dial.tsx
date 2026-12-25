/** Dial.tsx — the map of keys and chords. The key's section is red, the current chord green; click a chord to add it to the song.
    The simplified dial is plain and still, with all of it in sight */

import { useRef } from 'react'

import { useOnScreen } from '../../session/useOnScreen'
import type { HistoryItem, KeyInfo, Suggestion } from '../../types'
import { chordId, dialChords, dialView, keyStep, point, RIM, RINGS, simplePlace } from './dialLayout'
import { DialName, starSpot } from './DialName'
import { DialPath } from './DialPath'
import { useDialTravel } from './useDialTravel'

const at = (radius: number, degrees: number) => {
  const { x, y } = point(radius, degrees)
  return `${x.toFixed(1)} ${y.toFixed(1)}`
}
const line = (degrees: number, from: number, to: number) => `M${at(from, degrees)}L${at(to, degrees)}`

const TICKS = Array.from({ length: 180 }, (_, i) =>
  line(i * 2, 492, 492 - (i % 15 === 0 ? 15 : i % 5 === 0 ? 10 : 6))).join('')
const SPOKES = Array.from({ length: 12 }, (_, i) => line(i * 30 + 15, RINGS.hub, RINGS.outer)).join('')

// the key's section, drawn pointing right and turned into place
const arc = (r: number) => `M${at(r, -45)}A${r} ${r} 0 0 1 ${at(r, 45)}`
const SECTION = `${arc(RINGS.outer)}L${at(RINGS.hub, 45)}A${RINGS.hub} ${RINGS.hub} 0 0 0 ${at(RINGS.hub, -45)}Z`
const SECTION_LINES = arc(RINGS.dims) + arc(RINGS.minors)
  + line(-15, RINGS.hub, RINGS.outer) + line(15, RINGS.hub, RINGS.outer)

const GLOWS: Record<string, [offset: number, color: string, opacity: number][]> = {
  now: [[0, '#fff', 1], [.14, '#fff3cf', .95], [.32, '#ffd873', .6], [.62, '#ffb53a', .2], [1, '#ff9a2e', 0]],
  ...Object.fromEntries(Object.entries({ home: '#ffce45', moody: '#c3b2ff', bright: '#ffb08a', borrowed: '#efe3cd', far: '#8f7dff' })
    .map(([mood, color]) => [mood, [[0, '#fffaf0', .95], [.13, color, .95], [.34, color, .52], [.66, color, .16], [1, color, 0]]])),
}

interface Props {
  keyInfo: KeyInfo | null
  song: HistoryItem[]
  selected: number | null // null follows the last chord
  suggestions: Suggestion[]
  simple: boolean
  onAdd: (name: string) => void
}

export function Dial({ keyInfo, song, selected, suggestions, simple, onAdd }: Props) {
  const section = useRef<HTMLElement>(null)
  const seen = useOnScreen(section)
  const step = keyInfo && keyStep(keyInfo)
  const travel = useDialTravel(step, simple)
  const place = simple ? simplePlace(step) : travel
  const { zoom, viewBox, shows } = dialView(place)
  const turn = keyInfo ? `rotate(${place.angle})` : undefined

  const chords = dialChords(keyInfo, place, zoom)
  const idOf = (chord: HistoryItem | Suggestion | undefined) => keyInfo && chord ? chordId(chord, keyInfo) : null
  const nowId = idOf(song[selected ?? song.length - 1])
  const nextIds = suggestions.map(idOf)
  const roles = chords.map((c) => c.id === nowId ? 'now' as const : nextIds.includes(c.id) ? 'next' as const : null)
  const landing = `${song.length} ${selected}` // a new current chord lands with a flash

  return (
    <section ref={section} className={`dial${keyInfo ? ' zoomed' : ''}${seen ? '' : ' still'}`} aria-label="Chords by key">
      <div className="dial-sky">
        <svg viewBox={viewBox}>
          {!simple && <image href="/listen/dial.webp" x={-RIM} y={-RIM} width={2 * RIM} height={2 * RIM} />}
          <g className="dial-lines">
            <circle className="dial-rim" r={RIM - 1} />
            {[492, ...Object.values(RINGS)].map((r) => <circle key={r} r={r} />)}
            <path d={TICKS} />
            <path className="dial-spokes" d={SPOKES} />
          </g>
          {turn && (
            <g className="dial-section" transform={turn}>
              {!simple && <image href="/listen/key-section.webp" x={-RIM} y={-RIM} width={2 * RIM} height={2 * RIM} />}
              <path className="dial-section-lines" d={SECTION_LINES} />
              <path className="dial-section-edge" d={SECTION} />
            </g>
          )}
          {!simple && (
            <>
              <defs>
                {Object.entries(GLOWS).map(([name, stops]) => (
                  <radialGradient key={name} id={`glow-${name}`}>
                    {stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
                  </radialGradient>
                ))}
              </defs>
              <g className="dial-glows">
                {chords.map((c, i) => {
                  const role = roles[i]
                  if (c.id === 'dim' && !role) return null // it has no star to glow
                  const size = role === 'now' ? 150 : role === 'next' ? 104 : c.lit ? 60 : 30
                  const color = role === 'now' ? (c.id === 'dim' ? 'home' : 'now') : // softer behind a name with no star
                    c.lit ? c.mood ?? 'borrowed' : 'far'
                  return <circle key={c.id} className={role ?? undefined} {...starSpot(c)} r={size / zoom} fill={`url(#glow-${color})`} />
                })}
              </g>
            </>
          )}
          <DialPath spots={song.slice(-4).map((played) => chords.find((c) => c.id === idOf(played)))} gap={22 / zoom} />
          {chords.map((c, i) => (
            <DialName key={c.id} chord={c} role={roles[i]} landing={landing} zoom={zoom} simple={simple} seen={shows(c)} onAdd={onAdd} />
          ))}
        </svg>
      </div>
      {turn && !simple && (
        <svg className="dial-mini" viewBox="-52 -52 104 104" aria-hidden="true">
          <circle r="50" />
          <path d="M0 0L35.4 -35.4A50 50 0 0 1 35.4 35.4Z" transform={turn} />
        </svg>
      )}
    </section>
  )
}
