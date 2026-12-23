/* Fretboard.tsx - shows the user different fingerings of their scales*/

 
import { Panel } from '../shared/Panel'
import { shapeOf, shapesKey } from '../../session/capoShapes'
import { GUITARS, type GuitarName } from '../../session/guitars'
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
const SHOWN = 12 // how many frets fit on screen
const cxHelper = (fret: number) => fretX(fret - 0.5) //so its inbeteen frets
const CAPO_X = NUT_X - 6 // middle of the drawn capo, the open notes sit on it
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24] // fret markers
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
    chord: string | null // the last chord played
    guitar: GuitarName
    onGuitar: (guitar: GuitarName) => void
    capo: number // 0 is no capo
    onCapo: (capo: number) => void
}

export function Fretboard({
    data, keyInfo, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights,
    chord, guitar, onGuitar, capo, onCapo,
}: Props) {
    // notes of the picked scale that the key doesn't have, like Eb in C Dorian
    const isBorrowed = (pc: PitchClass) => !keyPcs.includes(pc)
    // the frets on screen, 0 is the nut or the capo; a high capo runs into the end of the neck
    const lastFret = Math.min(SHOWN, GUITARS[guitar].frets - capo)
    const frets = Array.from({ length: lastFret + 1 }, (_, i) => i)

    // frets count from the capo, the way you play them
    const pcAt = (string: number, fret: number) => (TUNING_PCS[string] + capo + fret) % 12
    const noteX = (fret: number) => {
        if (fret > 0) return cxHelper(fret)
        return capo ? CAPO_X : NUT_X - 12
    }

    const intervals = data ? intervalsIn(data) : []
    const litAt = (pc: PitchClass) => intervals.find((i) => i.pc === pc && highlights.includes(i.name))

    const dotColor = (pc: PitchClass) => {
        if (pc === data?.root) return 'var(--gold)'
        return isBorrowed(pc) ? 'var(--coral)' : 'var(--text)'
    }

    const shape = chord && shapeOf(chord, keyInfo, capo)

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

                <label>
                    Guitar
                    <select
                        className="fretboard-value"
                        value={guitar}
                        onChange={(e) => onGuitar(e.target.value as GuitarName)}
                    >
                        {Object.entries(GUITARS).map(([name, { label }]) => (
                            <option key={name} value={name}>{label}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Capo
                    <select
                        className="fretboard-value"
                        value={capo}
                        onChange={(e) => onCapo(Number(e.target.value))}
                    >
                        <option value={0}>None</option>
                        {Array.from({ length: GUITARS[guitar].maxCapo }, (_, i) => (
                            <option key={i + 1} value={i + 1}>Fret {i + 1}</option>
                        ))}
                    </select>
                </label>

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
            {capo > 0 && (
                <p className="fretboard-shapes">
                    Play <b>{shapesKey(keyInfo, capo)}</b> shapes.
                    {shape && <> The {chord} you just played is {/^[AEF]/.test(shape) ? 'an' : 'a'} <b>{shape}</b> shape.</>}
                </p>
            )}
            <svg viewBox="0 0 600 180" className="fretboard">
                {TUNING.map((name, string) => (
                    <g key={string}>
                        <line
                            x1={ NUT_X }
                            x2={fretX(lastFret)}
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
                {frets.map((i) => (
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
                {capo > 0 && (
                    <g>
                        <rect x={CAPO_X - 11} y={rowY(5) - 14} width={22} height={148} rx={11} fill="var(--capo)" />
                        <text className="fretboard-capo" x={CAPO_X} y={MARKER_Y}>{capo}</text>
                    </g>
                )}
                {data && TUNING.map((_, string) =>
                    frets.map((f) => {
                        const pc = pcAt(string, f)
                        if (!data.pcs.includes(pc) || (isBorrowed(pc) && !showBorrowed)) return null
                        const lit = litAt(pc)
                        return (
                            <g key={`${string}-${f}`}>
                                <circle
                                    cx={noteX(f)}
                                    cy={rowY(string)}
                                    r={lit ? 8.5 : 7}
                                    fill={lit?.color ?? dotColor(pc)}
                                    stroke={lit && isBorrowed(pc) ? 'var(--coral)' : 'none'}
                                    strokeWidth={2.5}
                                />
                                {lit && (
                                    <text className="fretboard-interval" x={noteX(f)} y={rowY(string)}>
                                        {lit.label}
                                    </text>
                                )}
                            </g>
                        )
                    }))}  
                {MARKERS.map((marker) => {
                    const fret = marker - capo
                    if (fret < 1 || fret > lastFret) return null
                    return (marker % 12 === 0 ? [-5, 5] : [0]).map((dx) => (
                        <circle key={`${marker}${dx}`} cx={cxHelper(fret) + dx} cy={MARKER_Y} r={3} fill="var(--muted)" />
                    ))
                })}
            </svg>
        </Panel>
    )
}
       