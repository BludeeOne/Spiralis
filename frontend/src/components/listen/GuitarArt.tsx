/** GuitarArt.tsx — the drawn guitar around the frets: its body, headstock and the wood of the neck. It slides with the neck */
import { GUITARS, type GuitarName } from '../../session/guitars'
import { AcousticBody } from './AcousticBody'
import { ElectricBody } from './ElectricBody'
import { Headstock } from './Headstock'
import { BRIDGE_X, EDGE_X, fretX, NECK_H, NECK_TOP, NUT_X, rowY, TUNING } from './neck'

// barely visible wood grain along the acoustic's neck
const GRAIN = Array.from({ length: 11 }, (_, i) => {
    const y = 15.4 + i * 12.6
    return `M${NUT_X + 2} ${y}C${340 + i * 11} ${y - 7 + i * 0.6} ${760 - i * 17} ${y + 9 - i * 0.6} ${fretX(20)} ${y + 1}`
})

export function GuitarArt({ guitar }: { guitar: GuitarName }) {
  const neckEnd = fretX(GUITARS[guitar].frets)
  const width = neckEnd - NUT_X
  return (
    <g aria-hidden="true">
      <linearGradient id="body-gloss" gradientUnits="userSpaceOnUse" x1="-600" y1="-260" x2="100" y2="360">
          <stop offset="0" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".3" stopColor="#b9aef4" stopOpacity=".07" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset=".8" stopColor="#b9aef4" stopOpacity=".1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>

      <rect x={NUT_X} y={NECK_TOP + 8} width={width + 5} height={NECK_H} fill="var(--ink)" />
      <g transform={`translate(${neckEnd} 0)`}>
        {guitar === 'acoustic' ? <AcousticBody /> : <ElectricBody />}
        {/* the strings' shadows on the body */}
        {TUNING.map((_, string) => (
          <rect
            key={string}
            y={rowY(string) + 0.5}
            width={guitar === 'electric' ? BRIDGE_X : EDGE_X}
            height={3.3}
            fill="#0b090c"
            opacity={0.5}
          />
        ))}
      </g>
      <Headstock guitar={guitar} />
      <rect className="fretboard-wood" x={NUT_X} y={NECK_TOP} width={width} height={NECK_H} />
      <rect x={NUT_X} y={NECK_TOP + 1} width={width} height={3.6} fill="var(--neck-edge)" />
      {guitar === 'acoustic' && GRAIN.map((d, i) => (
        <path key={d} d={d} fill="none" stroke="#24100a" strokeWidth={1.2 + (i % 3) * 0.5} />
      ))}
    </g>
  )
}
