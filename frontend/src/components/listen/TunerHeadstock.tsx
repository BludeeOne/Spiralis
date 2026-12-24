/** TunerHeadstock.tsx — a headstock with each string's note beside its tuning peg, and the string being tuned lit up */
const TOP = 325 // the nut, where the strings leave the headstock

// low E first: its note, where its post stands, and where it crosses the nut
const STRINGS = [
  { name: 'E', x: 131, y: 232, nut: 146 },
  { name: 'A', x: 128, y: 162, nut: 159 },
  { name: 'D', x: 131, y: 92, nut: 172 },
  { name: 'G', x: 227, y: 92, nut: 186 },
  { name: 'B', x: 230, y: 162, nut: 199 },
  { name: 'E', x: 227, y: 232, nut: 212 },
]
const MIDDLE = 179

const HEAD = 'M179 34C170 16 146 10 124 19C104 27 101 43 107 58C113 98 113 176 104 250C103 282 137 292 137 330H221C221 292 255 282 254 250C245 176 245 98 251 58C257 43 254 27 234 19C212 10 188 16 179 34Z'
const GRAIN = [0, 1, 2, 3, 4, 5].map((i) => `M${120 + i * 21} ${40 + (i % 2) * 10}C${126 + i * 18} 130 ${116 + i * 22} 210 ${128 + i * 17} 262`).join('')
const SPIRAL = 'M' + Array.from({ length: 48 }, (_, i) => {
  const turn = i * 0.35, r = 1 + turn * 0.95
  return `${(MIDDLE + r * Math.cos(turn)).toFixed(1)} ${(66 + r * Math.sin(turn)).toFixed(1)}`
}).join('L')

interface Props {
  current: number | null // which string the note is closest to, 0 is the low E
  inTune: boolean
  leftHanded: boolean
}

export function TunerHeadstock({ current, inTune, leftHanded }: Props) {
  const look = (string: number) => (string === current ? (inTune ? ' current in-tune' : ' current') : '')

  return (
    // the neck runs on past the picture, down behind the bar at the bottom
    <svg className={`tuner-head${leftHanded ? ' left-handed' : ''}`} viewBox="0 0 358 350" preserveAspectRatio="xMidYMin meet" role="img" aria-label="The strings, low to high: E A D G B E">
      {STRINGS.map(({ name, x, y }, string) => {
        const side = x < MIDDLE ? 1 : -1
        return (
          <g key={string} className={`tuner-peg${look(string)}`}>
            <g transform={`translate(${MIDDLE} ${y}) scale(${side} 1)`}>
              <path d="M-89 -4h30v8h-30z" />
              <path className="tuner-key" d="M-91 -9C-91 -23 -121 -25 -124 -5C-125 18 -91 24 -91 9Z" />
              <circle cx={-153} r={24} />
            </g>
            <text x={MIDDLE - 153 * side} y={y + 1}>{name}</text>
          </g>
        )
      })}

      <path d={HEAD} transform="translate(5 7)" opacity={0.5} />
      <path className="tuner-wood" d={HEAD} />
      <path d={GRAIN} fill="none" stroke="#24100a" strokeWidth={2} />
      <path d={SPIRAL} fill="none" stroke="var(--gold)" strokeWidth={2.2} />
      <path className="tuner-neck" d={`M137 ${TOP}V900H221V${TOP}`} />

      {STRINGS.map(({ x, y, nut }, string) => (
        <g key={string} className={`tuner-string${look(string)}`}>
          <path d={`M${x} ${y}L${nut} ${TOP + 5}V900`} strokeWidth={2.9 - string * 0.32} />
          <circle cx={x} cy={y} r={8.5} />
          <circle className="tuner-post" cx={x} cy={y} r={2.6} />
        </g>
      ))}
      <rect x={134} y={TOP} width={90} height={10} rx={2} fill="#fff6e2" stroke="var(--ink)" strokeWidth={2} />
    </svg>
  )
}
