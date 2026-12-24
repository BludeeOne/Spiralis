/**
 * Headstock.tsx — the end of the neck with the tuning pegs, one for each guitar.
 * Drawn at the size of the approved design, where the nut is at x = 222 and the strings
 * run between y = 316 and y = 526, then scaled to meet the neck.
 */
import type { GuitarName } from '../../session/guitars'

const INK = 'var(--ink)'
const RED = '#c4182a'

const HEADS = {
  electric: {
    fill: '#fff3dc',
    peg: '#fff6e2',
    outline: 'M226 286 C212 284 202 264 182 262 L64 242 L4 204 C22 256 48 296 46 356 C46 426 44 486 40 646 L78 592 L182 580 C202 578 212 558 226 556Z',
  },
  acoustic: {
    fill: '#6e3c1d',
    peg: '#e9b45c',
    outline: 'M226 286 C208 282 198 266 174 264 L30 250 C14 276 34 306 30 346 C26 386 10 396 10 421 C10 446 26 456 30 496 C34 536 14 566 30 592 L174 578 C198 576 208 560 226 556Z',
  },
}

// tape on the electric: path, color, width
const TAPE: [string, string, number][] = [
  ['M-10 336 L190 236', RED, 26], ['M20 646 L230 376', RED, 34], ['M-10 436 L230 506', RED, 14],
  ['M30 226 L150 606', INK, 15], ['M0 386 L230 326', INK, 9], ['M60 616 L220 496', INK, 7],
]

const PEGS = [0, 1, 2].flatMap((i) => [
  `translate(${84 + i * 34} ${250 + i * 5})`,
  `translate(${84 + i * 34} ${586 - i * 3}) scale(1 -1)`,
])

export function Headstock({ guitar }: { guitar: GuitarName }) {
  const { fill, peg, outline } = HEADS[guitar]
  return (
    <g transform="translate(-81.86 -160.57) scale(.5714)">
      <path d={outline} transform="translate(9 14)" fill={INK} />
      {PEGS.map((place) => (
        <g key={place} transform={place}>
          <rect x={-4} y={-14} width={8} height={20} fill={INK} />
          <rect x={-12} y={-36} width={24} height={24} rx={8} fill={peg} stroke={INK} strokeWidth={5} />
        </g>
      ))}
      <clipPath id="headstock-outline"><path d={outline} /></clipPath>
      <path d={outline} fill={fill} />
      <g clipPath="url(#headstock-outline)" fill="none">
        {guitar === 'electric'
          ? TAPE.map(([d, color, width]) => <path key={d} d={d} stroke={color} strokeWidth={width} />)
          : Array.from({ length: 13 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${256 + i * 26} C60 ${242 + i * 27} 110 ${286 + i * 25} 240 ${266 + i * 26}`}
              stroke="#633418"
              strokeWidth={2 + (i % 2)}
            />
          ))}
      </g>
      <path d={outline} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </g>
  )
}
