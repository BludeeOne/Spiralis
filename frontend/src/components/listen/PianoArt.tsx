/** PianoArt.tsx — the inside of a grand piano behind the keys, and BOOGIE! under them. Drawn at the size of the approved design */
import { ShoutLetters, type ShoutWord } from './Shout'

const INK = 'var(--ink)'
const CREAM = '#fff6e2'
const GOLD = '#f9b934'

// the curved side of the piano, lower by dy
const rim = (dy: number) =>
  `M-80 ${110 + dy}C260 ${70 + dy} 470 ${95 + dy} 650 ${190 + dy}S980 ${262 + dy} 1120 ${212 + dy}S1400 ${150 + dy} 1560 ${205 + dy}`
const inside = (dy: number) => `${rim(dy)}V360H-80Z`

const STRINGS = Array.from({ length: 46 }, (_, i) => i)
const BASS_STRINGS = Array.from({ length: 13 }, (_, i) => i) // these cross over the others
const BARS = [330, 700, 1090]

const BOOGIE: ShoutWord = [
  ['B', 925, 146, 1, 114],
  ['O', 990, 130, -7, 119],
  ['O', 1056, 132, 1, 124],
  ['G', 1124, 114, -7, 129],
  ['I', 1194, 114, 1, 134],
  ['E', 1231, 103, -6, 139],
  ['!', 1295, 96, -3, 144],
]

export function PianoInside() {
  return (
    <svg className="piano-inside" viewBox="0 0 1470 360" aria-hidden="true">
      <pattern id="plate-dots" width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx={5.5} cy={5.5} r={2.5} fill="#ee7d22" />
      </pattern>
      <clipPath id="plate"><path d={inside(40)} /></clipPath>
      <path d={inside(22)} fill={INK} transform="translate(10 -8)" />
      <path d={inside(8)} fill={CREAM} stroke={INK} strokeWidth={6} />
      <path d={inside(24)} fill={GOLD} stroke={INK} strokeWidth={4} />
      <path d={inside(24)} fill="url(#plate-dots)" />
      <g clipPath="url(#plate)">
        {STRINGS.map((i) => (
          <path key={i} d={`M${20 + i * 32} 340L${-70 + i * 34.2} -40`} stroke={i % 2 ? '#fff3dc' : '#ffe2a0'} strokeWidth={3.6 - i * 0.05} />
        ))}
        {BASS_STRINGS.map((i) => <path key={i} d={`M${-60 + i * 30} 340L${250 + i * 30} -40`} stroke="#a4431c" strokeWidth={5.5} />)}
        {BARS.map((x, i) => <path key={x} d={`M${x} 360L${x - 60 + i * 20} 40h40L${x + 46} 360Z`} fill={GOLD} stroke={INK} strokeWidth={5} />)}
      </g>
    </svg>
  )
}

export function Boogie() {
  return <svg className="shout" viewBox="0 0 1470 160" aria-hidden="true"><ShoutLetters word={BOOGIE} /></svg>
}
