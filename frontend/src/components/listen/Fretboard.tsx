/* Fretboard.tsx - shows the user different fingerings of their scales*/

 
import { Panel } from '../shared/Panel'
import { intervalsIn, type Interval } from '../../session/intervals'
import { scaleOptions, shownPick, type ScalePick } from '../../session/scalePick'
import type { KeyInfo, PitchClass, ScaleResponse } from "../../types"
import { HighlightPicker } from './HighlightPicker'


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

interface Props {
    data: ScaleResponse | null // null when the scale could not be loaded
    keyInfo: KeyInfo
    keyPcs: PitchClass[]
    pick: ScalePick
    onPick: (pick: ScalePick) => void
    showBorrowed: boolean
    onShowBorrowed: (show: boolean) => void
    highlights: Interval[]
    onHighlights: (highlights: Interval[]) => void
}

export function Fretboard({
    data, keyInfo, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights,
}: Props) {
    // notes of the picked scale that the key doesn't have, like Eb in C Dorian
    const isBorrowed = (pc: PitchClass) => !keyPcs.includes(pc)
    const pcAt = (string: number, fret: number) => (TUNING_PCS[string] + fret) % 12

    const intervals = data ? intervalsIn(data) : []
    const litAt = (pc: PitchClass) => intervals.find((i) => i.pc === pc && highlights.includes(i.name))

    const dotColor = (pc: PitchClass) => {
        if (pc === data?.root) return 'var(--gold)'
        return isBorrowed(pc) ? 'var(--coral)' : 'var(--text)'
    }

    return (
        <Panel title="Fretboard" area="fretboard" >
            <div className="fretboard-bar">
                <div>
                    Key
                    <span
                        className="fretboard-value"
                        style={{ color: keyInfo.mode === 'major' ? 'var(--major)' : 'var(--minor)' }}
                    >
                        {keyInfo.name}
                    </span>
                </div>

                <label>
                    Scale
                    <select
                        className="fretboard-value"
                        value={shownPick(pick, keyInfo.mode)}
                        onChange={(e) => onPick(e.target.value as ScalePick)}
                    >
                        {scaleOptions(keyInfo.mode).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </label>

                <HighlightPicker
                    highlights={highlights}
                    available={intervals.map((i) => i.name)}
                    onHighlights={onHighlights}
                />

                <ul className="fretboard-legend">
                    <li><i style={{ background: 'var(--gold)' }} /> Root</li>
                    <li><i style={{ background: 'var(--text)' }} /> In the key</li>
                    {data?.pcs.some(isBorrowed) && (
                        <li>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={showBorrowed}
                                    onChange={(e) => onShowBorrowed(e.target.checked)}
                                />
                                <i style={{ background: 'var(--coral)' }} /> Borrowed notes
                            </label>
                        </li>
                    )}
                </ul>
            </div>
            <svg viewBox="0 0 600 180" className="fretboard">
                {TUNING.map((name, string) => (
                    <g key={string}>
                        <line
                            x1={ NUT_X }
                            x2={fretX(12)}
                            y1={rowY(string)}
                            y2={rowY(string)}
                            stroke="currentColor"
                        />
                        <text
                            x={10}
                            y={rowY(string)}
                            fill="currentColor"
                            dominantBaseline="middle"
                        >
                            {name}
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
                {data?.strings.map((s) =>
                    s.frets.filter((f) => showBorrowed || !isBorrowed(pcAt(s.string, f))).map((f) => {
                        const pc = pcAt(s.string, f)
                        const lit = litAt(pc)
                        return (
                            <g key={`${s.string}-${f}`}>
                                <circle
                                    cx={cxHelper(f)}
                                    cy={rowY(s.string)}
                                    r={lit ? 8.5 : 7}
                                    fill={lit?.color ?? dotColor(pc)}
                                    stroke={lit && isBorrowed(pc) ? 'var(--coral)' : 'none'}
                                    strokeWidth={2.5}
                                />
                                {lit && (
                                    <text className="fretboard-interval" x={cxHelper(f)} y={rowY(s.string)}>
                                        {lit.label}
                                    </text>
                                )}
                            </g>
                        )
                    }))}  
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
       