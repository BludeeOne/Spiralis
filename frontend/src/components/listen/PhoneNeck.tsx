/** PhoneNeck.tsx — a phone has no room for a headstock: a plain board, and a strip behind the tuning letters */
import type { GuitarName } from '../../session/guitars'
import { NUT_X, PHONE, VIEW } from './neck'

const { top, height } = PHONE
const LEFT = VIEW.x
const NUT_EDGE = NUT_X - 3.5

/** Slides along with the frets. */
export const PhoneBoard = () => (
  <g>
    <rect x={LEFT} y={top + 9} width={2000} height={height} fill="var(--ink)" />
    <rect className="fretboard-wood" x={LEFT} y={top} width={2000} height={height} />
    <rect x={LEFT} y={top + 1.5} width={2000} height={5} fill="var(--neck-edge)" />
  </g>
)

/** Stays where it is, so the letters are there with a capo on, too. */
export const LetterStrip = ({ guitar }: { guitar: GuitarName }) => (
  <g>
    <rect x={LEFT} y={top} width={NUT_EDGE - LEFT} height={height} fill={guitar === 'electric' ? '#fff3dc' : '#f0cf96'} stroke="var(--ink)" strokeWidth={3.4} />
    {/* the electric's stripes, clear of the letters */}
    {guitar === 'electric' && <path d="M-82 -29L41 -41V-31L-82 -19ZM-82 183L41 195V205L-82 193Z" fill="#d3202f" />}
  </g>
)
