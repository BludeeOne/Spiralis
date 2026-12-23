/**
 * ElectricBody.tsx — the end of the electric: a red body covered in tape stripes, one
 * pickup and a locking tremolo. The stripes nod to Eddie Van Halen's guitar, but the layout is our own.
 * x = 0 is the last fret; the strings run between y = 20 and y = 140.
 */
import { rowY, TUNING } from './neck'

const BLACK = '#0b090c'
const WHITE = '#f3efe6'
const PICKUP_X = 92
const TREMOLO_X = 170

// traced from a photo: both sides scoop in toward the body, then swing out to the horns
const OUTLINE = [
  'M-262,150 C-257.7,150.7 -242.7,151 -236,154 C-229.3,157 -224,162.7 -222,168 C-220,173.3 -219.3,180 -224,186 C-228.7,192 -235.7,199 -250,204 C-264.3,209 -285,212.7 -310,216 C-335,219.3 -385,222.7 -400,224 V260 H620 V-90 H-190',
  'L-190,-64 C-183.3,-62.8 -163.7,-60 -150,-57 C-136.3,-54 -119.7,-50.8 -108,-46 C-96.3,-41.2 -85.8,-34 -80,-28 C-74.2,-22 -72.3,-15.2 -73,-10 C-73.7,-4.8 -77.8,-0.7 -84,3 C-90.2,6.7 -105.7,10.5 -110,12 Z',
].join(' ')

// x1, y1, x2, y2, width; the black tape goes over the white
const WHITE_TAPE = [
  [-404, 52, 234, -102, 9], [-324, 420, 94, -240, 5], [-358, 54, 258, 296, 12], [-132, 398, 132, -218, 14],
  [-192, 122, 402, 224, 6], [-242, -104, 242, 94, 6], [-4, -212, 84, 382, 4], [-172, 114, 422, -84, 13],
  [-172, 153, 422, 25, 4], [-18, 366, 268, -206, 7], [42, -164, 328, 254, 11], [-18, 314, 378, 6, 9],
  [-204, -114, -6, 84, 4], [-330, 108, 0, 262, 5],
]
const BLACK_TAPE = [
  [-184, 374, 124, -209, 10], [-176, -70, 396, 260, 8], [102, 382, 278, -212, 9], [-484, 14, 594, -66, 6],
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
        <rect x={-470} y={-90} width={1100} height={350} fill="#b3121d" />
        {tape(WHITE_TAPE, WHITE)}
        {tape(BLACK_TAPE, BLACK)}
        <rect x={-470} y={-90} width={1100} height={350} fill="url(#body-gloss)" opacity={0.7} />
      </g>
      <path d={OUTLINE} fill="none" stroke="#3d0308" strokeWidth={1.5} />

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
