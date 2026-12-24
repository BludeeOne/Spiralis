/**
 * ElectricBody.tsx — the end of the electric: a red body covered in tape stripes, one
 * pickup and a locking tremolo. The stripes nod to Eddie Van Halen's guitar, but the layout is our own.
 * x = 0 is the last fret; the strings run between y = 20 and y = 140.
 */
import { BRIDGE_X, rowY, TUNING } from './neck'

const BLACK = '#0b090c'
const WHITE = '#f3efe6'
const PICKUP_X = 92
const TREMOLO_X = BRIDGE_X - 14

// traced from a photo: both sides scoop in toward the body, then swing out to the horns.
// Only the horns show whole; the rest runs far off the picture
const OUTLINE = [
  'M-339.7,150 C-334.1,150.7 -314.6,151 -306.0,154 C-297.3,157 -290.4,162.7 -287.8,168 C-285.2,173.3 -284.3,180 -290.4,186 C-296.5,192 -305.6,199 -324.1,204 C-342.6,209 -369.5,212.7 -401.9,216 C-434.3,219.3 -499.1,222.7 -518.6,224 C-560,228 -604,236 -640,248 C-676,260 -680,288 -646,312 C-600,372 -420,440 -200,480 V1500 H900 V-1500 H-100 V-400',
  'C-300,-300 -500,-250 -620,-192 C-664,-168 -652,-126 -600,-116 L-246.3,-64 C-237.6,-62.8 -212.2,-60 -194.5,-57 C-176.7,-54 -155.2,-50.8 -140.0,-46 C-124.8,-41.2 -111.2,-34 -103.7,-28 C-96.2,-22 -93.7,-15.2 -94.6,-10 C-95.5,-4.8 -100.9,-0.7 -108.9,3 C-116.9,6.7 -137.0,10.5 -142.6,12 Z',
].join(' ')

// x1, y1, x2, y2, width; the black tape goes over the white
const WHITE_TAPE = [
  [-1424, 299, 808, -241, 9], [-992, 1476, 470, -834, 5], [-1343, -334, 812, 514, 12], [-555, 1383, 370, -772, 14],
  [-1143, -42, 937, 316, 6], [-1017, -420, 678, 272, 6], [-144, -1163, 163, 917, 4], [-1123, 430, 957, -262, 13],
  [-1123, 358, 957, -90, 4], [-475, 1282, 525, -721, 7], [-415, -832, 585, 630, 11], [-651, 806, 734, -271, 9],
  [-520, -430, 172, 262, 4], [-858, -139, 297, 401, 5],
]
const BLACK_TAPE = [
  [-676, 1307, 401, -734, 10], [-1092, -598, 911, 557, 8], [-179, 1333, 436, -747, 9], [-2208, 142, 1564, -138, 6],
]

const tape = (stripes: number[][], color: string) =>
  stripes.map(([x1, y1, x2, y2, width], i) => (
    <line key={color + i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} />
  ))

export function ElectricBody() {
  return (
    <g>
      <clipPath id="electric-outline"><path d={OUTLINE} /></clipPath>
      <g clipPath="url(#electric-outline)">
        <rect x={-760} y={-1500} width={1660} height={3000} fill="#b3121d" />
        {tape(WHITE_TAPE, WHITE)}
        {tape(BLACK_TAPE, BLACK)}
        <rect x={-760} y={-1500} width={1660} height={3000} fill="url(#body-gloss)" opacity={0.7} />
      </g>
      <path d={OUTLINE} fill="none" stroke="var(--ink)" strokeWidth={5} />

      <rect x={PICKUP_X} y={8} width={58} height={144} rx={4} fill={BLACK} stroke="#3b3642" />
      {[15, 43].map((coil) => (
        <g key={coil}>
          <rect x={PICKUP_X + coil - 11} y={12} width={22} height={136} rx={8} fill="#1b181f" />
          {TUNING.map((_, string) => (
            <g key={string} transform={`translate(${PICKUP_X + coil} ${rowY(string)})`}>
              <circle r={3.6} fill="#77727f" />
              <path d="M-2.2,-2.8 l4.4,5.6" stroke="#1b181f" strokeWidth={1.1} />
            </g>
          ))}
        </g>
      ))}

      <rect x={TREMOLO_X} y={2} width={80} height={156} rx={5} fill="#17141a" stroke="#4a4552" />
      {TUNING.map((_, string) => (
        <g key={string} transform={`translate(${TREMOLO_X + 6} ${rowY(string)})`}>
          <rect y={-9} width={44} height={18} rx={2} fill="#2a2630" stroke="#57515f" strokeWidth={0.8} />
          <circle cx={8} r={2.6} fill="#8d8896" />
        </g>
      ))}
    </g>
  )
}
