/* Fretboard.tsx - shows the user different fingerings of their scales*/

 
import { Panel } from '../shared/Panel'
import type { ScaleResponse } from "../../types"


//need to flip the strings since its upside down
const flipString = (stringNum: number) => 5 - stringNum
const TUNING = ["E", "A", "D", "G", "B", "E"]
const TUNING_PCS = [4, 9, 2, 7, 11, 4] // EADGBE in pitch classes, gonna need to change for other tunings
const rowY = (stringNum: number) => 20 + flipString(stringNum) * 24
const NUT_X = 45
const FRET_W = (600 - NUT_X - 10) / 12
const fretX = (i:number) => NUT_X + i * FRET_W
const cxHelper = (fret: number) => fret === 0 ? NUT_X - 12 : fretX(fret - 0.5) //so its inbeteen frets
const MARKERS = [3, 5, 7, 9, 12] // fret markers
const MARKER_Y = rowY(-1)  

const MODE_NAMES: Record<string, string> = {
    major: 'Ionian',
    natural_minor: 'Aeolian',
    major_pentatonic: 'Major pentatonic',
    minor_pentatonic: 'Minor pentatonic'
}

export function Fretboard({ data, keyName }: { data: ScaleResponse; keyName?: string }) {    return (
        <Panel title="Fretboard" area="fretboard" >
            <div className="fretboard-bar">
                <div>
                    Key
                    <span
                        className="fretboard-value"
                        style={{ color: data.mode.startsWith('major') ? 'var(--major)' : 'var(--minor)' }}
                    >
                        {keyName ?? '—'}
                    </span>
                </div>

                <div>
                    Scale
                    <span className="fretboard-value">
                        {MODE_NAMES[data.mode] ?? data.mode}
                    </span>
                </div>
            </div>
            <svg viewBox="0 0 600 180" className="fretboard">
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
                {data.strings.map((s) => 
                    s.frets.map((f) => (
                        <circle
                            key={`${s.string}-${f}`}
                            cx={cxHelper(f)}
                            cy={rowY(s.string)}
                            r={7}
                            fill={ (TUNING_PCS[s.string] + f) % 12 === data.root ? "var(--gold)" : "var(--text)" }
                        />
                )))}  
                {MARKERS.map((f) =>
                    f === 12 ? (
                        <g key={f}>
                            <circle cx={cxHelper(f) - 5} cy={MARKER_Y} r={3} fill="var(--muted)" />
                            <circle cx={cxHelper(f) + 5} cy={MARKER_Y} r={3} fill="var(--muted)" />
                        </g>
                    ) : (
                        <circle key={f} cx={cxHelper(f)} cy={MARKER_Y} r={3} fill="var(--muted)" />
                    )
                )}  
            </svg>
        </Panel>
    )
}
       