/** DialName.tsx — one chord on the dial: a star with its name under it, and a button. On the simplified dial the star is a dot */

import type { DialChord } from './dialLayout'
import { star } from './star'

const STAR = star(.16)
const FLASH = star(.12)
const FLASH_CORNERS = star(.2, Math.PI / 4)

/** The middle of a chord's star. */
export const starSpot = ({ x, y, size, id }: DialChord) => ({ cx: x, cy: id === 'dim' ? y : y - size * .35 })

interface Props {
  chord: DialChord
  role: 'now' | 'next' | null // the current chord, or one to try next
  landing: string // changes when a chord becomes the current one, which plays its landing
  zoom: number
  simple: boolean
  seen: boolean // the Tab key skips chords that are out of sight
  onAdd: (name: string) => void
}

export function DialName({ chord, role, landing, zoom, simple, seen, onAdd }: Props) {
  const { id, add, label, size, lit, mood } = chord
  const { cx, cy } = starSpot(chord)
  const now = role === 'now'
  const dim = id === 'dim' // the seventh chord is only a name, with no star
  const reach = 34 / zoom // a click near the star counts, too
  const nameSize = now ? size * 1.7 : size

  return (
    <g className={`dial-chord mood-${lit ? mood ?? 'borrowed' : 'far'} ${role ?? ''}`} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`}
      role="button" tabIndex={seen ? 0 : -1} aria-label={`Add ${add}`} aria-current={now || undefined} onClick={() => onAdd(add)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault() // a space would scroll the page
        onAdd(add)
      }}>
      <circle className="dial-reach" r={reach} cy={dim ? 0 : reach * .35} />
      {now && !dim && !simple && (
        <g key={landing} className="dial-flash">
          <g transform={`scale(${46 / zoom})`}><path d={FLASH} /></g>
          <g transform={`scale(${25 / zoom})`}><path d={FLASH_CORNERS} /></g>
        </g>
      )}
      {simple && role === 'next' && <circle className="dial-ring" r={28 / zoom} />}
      {simple && !dim && <circle className="dial-star" r={(now ? 8 : lit ? 4 : 2) / zoom} />}
      {!simple && !dim && <path className="dial-star" d={STAR} transform={`scale(${(size * (role === 'next' ? .56 : lit ? .42 : .3)).toFixed(1)})`} />}
      <text key={now ? `name ${landing}` : 'name'} y={dim ? nameSize * .35 : size * .42 + nameSize * .7} fontSize={nameSize}>{label}</text>
    </g>
  )
}
