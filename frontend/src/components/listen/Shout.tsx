/** Shout.tsx — SHRED! or STRUM in big floating letters under the neck, while no capo has brought the body there */
import type { GuitarName } from '../../session/guitars'
import { DESIGN_TO_NECK, VIEW_BOX } from './neck'

export type ShoutWord = [letter: string, x: number, y: number, turn: number, size: number][]

const WORDS: Record<GuitarName, ShoutWord> = {
  electric: [
    ['S', 930, 755, 1, 129],
    ['H', 988, 732, -7, 136],
    ['R', 1058, 737, 1, 144],
    ['E', 1127, 714, -7, 152],
    ['D', 1191, 719, 1, 159],
    ['!', 1269, 696, -7, 166],
  ],
  acoustic: [
    ['S', 940, 755, 1, 129],
    ['T', 998, 732, -7, 136],
    ['R', 1056, 737, 1, 144],
    ['U', 1126, 714, -7, 152],
    ['M', 1200, 719, 1, 159],
  ],
}

interface Props {
  guitar: GuitarName
  hidden: boolean
  leftHanded: boolean // the headstock is on this side then, so the word gets smaller to fit beside it
}

export function Shout({ guitar, hidden, leftHanded }: Props) {
  return (
    <svg className={`shout${hidden ? ' hidden' : ''}`} viewBox={VIEW_BOX} aria-hidden="true">
      <g transform={`${DESIGN_TO_NECK}${leftHanded ? ' translate(915 748) scale(.68) translate(-930 -748)' : ''}`}>
        <ShoutLetters word={WORDS[guitar]} />
      </g>
    </svg>
  )
}

export function ShoutLetters({ word }: { word: ShoutWord }) {
  return word.map(([letter, x, y, turn, size], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`} fontSize={size}>
      {/* each letter floats at its own pace */}
      <g
        className="loop shout-letter"
        style={{ animationDuration: `${2.6 + 0.37 * ((i * 3) % 5)}s`, animationDelay: `${-0.43 * i}s` }}
      >
        <text x={9} y={11} fill="var(--ink)" strokeWidth={16}>{letter}</text>
        <text fill="#fff3dc" strokeWidth={13}>{letter}</text>
      </g>
    </g>
  ))
}
