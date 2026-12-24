/** Dial.tsx — the map of keys and chords. The key's section is red; click a chord to add it to the song */

import type { KeyInfo } from '../../types'
import { dialChords, dialView, keyStep, point, RIM, RINGS, stepAngle, type DialChord } from './dial'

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

const STAR = 'M0 -1L.113 -.113L1 0L.113 .113L0 1L-.113 .113L-1 0L-.113 -.113Z'

interface Props {
  keyInfo: KeyInfo | null
  onAdd: (name: string) => void
}

export function Dial({ keyInfo, onAdd }: Props) {
  const step = keyInfo && keyStep(keyInfo)
  const { zoom, viewBox, shows } = dialView(step)
  const turn = step === null ? undefined : `rotate(${stepAngle(step)})`

  return (
    <section className="dial" aria-label="Chords by key">
      <div className="dial-sky">
        <svg viewBox={viewBox}>
          <image href="/listen/dial.webp" x={-RIM} y={-RIM} width={2 * RIM} height={2 * RIM} />
          <g className="dial-lines">
            <circle className="dial-rim" r={RIM - 1} />
            {[492, ...Object.values(RINGS)].map((r) => <circle key={r} r={r} />)}
            <path d={TICKS} />
            <path className="dial-spokes" d={SPOKES} />
          </g>
          {turn && (
            <g className="dial-section" transform={turn}>
              <image href="/listen/key-section.webp" x={-RIM} y={-RIM} width={2 * RIM} height={2 * RIM} />
              <path className="dial-section-lines" d={SECTION_LINES} />
              <path d={SECTION} />
            </g>
          )}
          {dialChords(keyInfo, zoom).map((c) => (
            <Chord key={c.id} chord={c} reach={34 / zoom} seen={shows(c)} onAdd={onAdd} />
          ))}
        </svg>
      </div>
      {turn && (
        <svg className="dial-mini" viewBox="-52 -52 104 104" aria-hidden="true">
          <circle r="50" />
          <path d="M0 0L35.4 -35.4A50 50 0 0 1 35.4 35.4Z" transform={turn} />
        </svg>
      )}
    </section>
  )
}

interface ChordProps {
  chord: DialChord
  reach: number // how far around the star a click still counts
  seen: boolean // the Tab key skips chords that are out of sight
  onAdd: (name: string) => void
}

function Chord({ chord, reach, seen, onAdd }: ChordProps) {
  const { add, label, x, y, size, mood } = chord
  const dim = chord.id === 'dim' // the seventh chord is only a name, with no star

  return (
    <g className={`dial-chord ${mood ?? 'far'}`} transform={`translate(${x.toFixed(1)} ${(y - size * .35).toFixed(1)})`}
      role="button" tabIndex={seen ? 0 : -1} aria-label={`Add ${add}`} onClick={() => onAdd(add)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault() // a space would scroll the page
        onAdd(add)
      }}>
      <circle className="dial-reach" r={reach} cy={dim ? size * .35 : reach * .35} />
      {!dim && <path className="dial-star" d={STAR} transform={`scale(${(size * (mood ? .42 : .3)).toFixed(1)})`} />}
      <text y={size * (dim ? .7 : 1.12)} fontSize={size}>{label}</text>
    </g>
  )
}
