/* Fretboard.tsx - shows the user different fingerings of their scales*/

 
import { Panel } from './Panel'
import type { ScaleResponse } from "../types"

//need to flip the strings since its upside down
const flipString = (stringNum: number) => 5 - stringNum
const TUNING = ["E", "A", "D", "G", "B", "E"]
const rowY = (stringNum: number) => 20 + flipString(stringNum) * 24
const NUT_X = 45
const FRET_W = (600 - NUT_X - 10) / 12
const fretX = (i:number) => NUT_X + i * FRET_W

export function Fretboard({ data }: { data: ScaleResponse }) {
    return (
        <Panel title="Fretboard" area="fretboard" >
            <svg viewBox="0 0 600 160" className="fretboard">
                {data.strings.map((s) => (
                    <g key={s.string}>
                        <line
                            x1={ NUT_X }
                            x2={fretX(12)}
                            y1={rowY(s.string)}
                            y2={rowY(s.string)}
                            stroke="currentColor"
                        />
                        <text
                            x={10}
                            y={rowY(s.string)}
                            fill="currentColor"
                            dominantBaseline="middle"
                        >
                            {TUNING[s.string]}
                        </text>
                    </g>
                ))}
                {Array.from({ length: 13 }, (_, i) => (
                    <line
                        key={i}
                        x1={fretX(i)}
                        x2={fretX(i)}
                        y1={rowY(0)}
                        y2={rowY(5)}
                        stroke="currentColor"
                        strokeWidth={i === 0 ? 4 : 1}
                    />
                ))}
            </svg>
        </Panel>
    )
}
       