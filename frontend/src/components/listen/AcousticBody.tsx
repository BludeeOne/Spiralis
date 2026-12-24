/**
 * AcousticBody.tsx — the end of the acoustic, after Erik's Ovation: a black top with
 * cream binding, a cutaway and a carved ring around the sound hole.
 * x = 0 is the last fret; the strings run between y = 20 and y = 140.
 */
const BLACK = '#0b090c'
const CREAM = '#d6cbbd'
const HOLE = { cx: 72, cy: 80 }
const LEAVES = 26

// traced from a photo: the bass side drops from the neck at the 14th fret, the treble
// side scoops past the ring. Both run off the picture, so the guitar doesn't seem to end there.
const OUTLINE = [
  'M-272.5,150 C-273,152.3 -274.8,158.3 -275.5,164 C-276.2,169.7 -276.7,177 -276.5,184 C-276.3,191 -276,198 -274.5,206 C-273,214 -268.7,227.7 -267.5,232 V240 H592 V-100 H-20',
  'L-20,-100 C-18.7,-96.7 -15.2,-87.3 -12,-80 C-8.8,-72.7 -4.3,-63.7 -1,-56 C2.3,-48.3 6.5,-40.7 8,-34 C9.5,-27.3 9.3,-21.5 8,-16 C6.7,-10.5 3.7,-5.7 0,-1 C-3.7,3.7 -11.7,9.8 -14,12 Z',
].join(' ')

export function AcousticBody() {
  return (
    <g>
      <defs>
        <radialGradient id="sound-hole">
          <stop offset=".5" stopColor="#1c1512" />
          <stop offset="1" stopColor="#050406" />
        </radialGradient>
      </defs>

      <path d={OUTLINE} fill={BLACK} />
      <path d={OUTLINE} fill="url(#body-gloss)" />
      <g fill="none">
        <path d={OUTLINE} stroke={CREAM} strokeWidth={5} />
        <path d={OUTLINE} stroke={BLACK} strokeWidth={2.4} />
        <path d={OUTLINE} stroke={CREAM} strokeWidth={0.9} />
      </g>

      <circle {...HOLE} r={107} fill={BLACK} stroke={CREAM} strokeWidth={2} />
      <circle {...HOLE} r={103} fill="none" stroke={CREAM} strokeWidth={0.7} />
      {Array.from({ length: LEAVES }, (_, i) => (
        <g
          key={i}
          transform={`translate(${HOLE.cx} ${HOLE.cy}) rotate(${(i * 360) / LEAVES}) translate(0 -91.5) scale(.86)`}
          fill="#cfcbd8"
        >
          <path d="M-11,6 C-9,-3 -3,-9 5,-9 C1,-5 1,-2 4,0 C-1,-1 -6,1 -11,6Z" />
          <path d="M11,-5 C9,4 3,9 -4,8 C0,5 0,2 -2,1 C3,2 7,0 11,-5Z" />
          <circle cx={-6} cy={-7} r={1.5} />
          <circle cx={7} cy={6.5} r={1.5} />
        </g>
      ))}
      <circle {...HOLE} r={80} fill="none" stroke={CREAM} strokeWidth={0.7} />
      <circle {...HOLE} r={77} fill="url(#sound-hole)" stroke={CREAM} strokeWidth={2} />

      <g transform={`rotate(-2 ${HOLE.cx} ${HOLE.cy})`}>
        <rect x={13} y={58} width={118} height={44} rx={1.5} fill="#cdbf9f" />
        <rect x={16} y={61} width={112} height={38} fill="none" stroke="#6b5637" strokeWidth={0.7} />
        <text className="guitar-label" x={HOLE.cx} y={86}>Mom’s Ovation</text>
      </g>
    </g>
  )
}
