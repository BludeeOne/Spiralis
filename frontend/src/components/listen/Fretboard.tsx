/* Fretboard.tsx - shows the user different fingerings of their scales*/

 
import { useEffect } from 'react'

import type { ScaleExample } from '../../audio/useScaleExample'
import { Panel } from '../shared/Panel'
import { GUITARS, type GuitarName } from '../../session/guitars'
import { intervalsIn, type Interval } from '../../session/intervals'
import { scaleOptions, shownPick, type ScalePick } from '../../session/scalePick'
import { OPEN_STRINGS, scaleWalk } from '../../session/scaleWalk'
import type { KeyInfo, PitchClass, ScaleResponse } from "../../types"
import { AcousticBody } from './AcousticBody'
import { ElectricBody } from './ElectricBody'
import { HighlightPicker } from './HighlightPicker'
import { rowY, TUNING } from './neck'


const TUNING_PCS = OPEN_STRINGS.map((midi) => midi % 12) // gonna need to change for other tunings
const NUT_X = 45
const FRET_W = (600 - NUT_X - 10) / 12
const fretX = (i:number) => NUT_X + i * FRET_W
const SHOWN = 12 // how many frets fit on screen
const cxHelper = (fret: number) => fretX(fret - 0.5) //so its inbeteen frets
const CAPO_X = NUT_X - 6 // middle of the drawn capo, the open notes sit on it
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24] // fret markers
const MARKER_Y = rowY(-1)
// the whole picture, tall enough for the guitar's body; the neck alone needs only 0 to 180
const TOP = -64
const BOTTOM = 214
const percent = (y: number) => `${(y / 600) * 100}%` // margins count in the picture's width, 600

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
    guitar: GuitarName
    onGuitar: (guitar: GuitarName) => void
    capo: number // 0 is no capo
    onCapo: (capo: number) => void
    example: ScaleExample
}

export function Fretboard({
    data, keyInfo, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights,
    guitar, onGuitar, capo, onCapo, example,
}: Props) {
    // notes of the picked scale that the key doesn't have, like Eb in C Dorian
    const isBorrowed = (pc: PitchClass) => !keyPcs.includes(pc)
    const { frets: neckFrets, bodyBelow, bodyAbove } = GUITARS[guitar]
    const frets = Array.from({ length: neckFrets }, (_, i) => i + 1)

    // the picture opens up only on the sides where the body has come into view
    const view = {
        marginTop: capo + SHOWN > bodyAbove ? 0 : percent(TOP),
        marginBottom: capo + SHOWN > bodyBelow ? 0 : percent(180 - BOTTOM),
    }
    // the neck is drawn from its nut and slides left until the capo's fret is where the nut was
    const slide = { transform: `translateX(${-capo * FRET_W}px)` }

    // an example of another scale, or in another spot, would no longer match the picture
    const { stop } = example
    useEffect(() => stop, [data, guitar, capo, stop])

    const hear = () => {
        if (example.playing) stop()
        else if (data) example.play(scaleWalk(data, capo, Math.min(SHOWN, neckFrets - capo)))
    }

    const pcAt = (string: number, fret: number) => (TUNING_PCS[string] + fret) % 12

    const intervals = data ? intervalsIn(data) : []
    const litAt = (pc: PitchClass) => intervals.find((i) => i.pc === pc && highlights.includes(i.name))

    const dotColor = (pc: PitchClass) => {
        if (pc === data?.root) return 'var(--gold)'
        return isBorrowed(pc) ? 'var(--coral)' : 'var(--text)'
    }

    const note = (string: number, fret: number, x: number) => {
        const pc = pcAt(string, fret)
        if (!data?.pcs.includes(pc)) return null
        const lit = litAt(pc)
        const sounding = example.note?.string === string && example.note.fret === fret
        // a hidden note still shows for the moment the example plays it
        const hidden = isBorrowed(pc) && !showBorrowed
        return (
            <g
                key={`${string}-${fret}`}
                className={`fretboard-note${hidden ? ' hidden' : ''}${sounding ? ' sounding' : ''}`}
            >
                <circle
                    cx={x}
                    cy={rowY(string)}
                    r={lit ? 8.5 : 7}
                    fill={lit?.color ?? dotColor(pc)}
                    stroke={lit && isBorrowed(pc) ? 'var(--coral)' : 'none'}
                    strokeWidth={2.5}
                />
                {lit && (
                    <text className="fretboard-interval" x={x} y={rowY(string)}>
                        {lit.label}
                    </text>
                )}
            </g>
        )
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
                <button type="button" className="fretboard-value fretboard-hear" onClick={hear} disabled={!data}>
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d={example.playing ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} />
                    </svg>
                    {example.playing ? 'Stop' : 'Hear it'}
                </button>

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
            <div className="fretboard-view">
                <svg viewBox={`0 ${TOP} 600 ${BOTTOM - TOP}`} className="fretboard" style={view}>
                    <defs>
                        <clipPath id="neck-view">
                            <rect x={NUT_X - 2} y={TOP} width={SHOWN * FRET_W + 4} height={BOTTOM - TOP} rx={5} />
                        </clipPath>
                        <linearGradient id="body-gloss" x2=".5" y2="1">
                            <stop offset="0" stopColor="#fff" stopOpacity=".2" />
                            <stop offset=".3" stopColor="#b9aef4" stopOpacity=".07" />
                            <stop offset=".55" stopColor="#fff" stopOpacity="0" />
                            <stop offset=".8" stopColor="#b9aef4" stopOpacity=".1" />
                            <stop offset="1" stopColor="#fff" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <g clipPath="url(#neck-view)">
                        <g className="fretboard-neck" style={slide}>
                            <g transform={`translate(${fretX(neckFrets)} 0)`} aria-hidden="true">
                                {guitar === 'acoustic' ? <AcousticBody /> : <ElectricBody />}
                                {TUNING.map((_, string) => (
                                    <rect key={string} y={rowY(string) + 0.3} width={SHOWN * FRET_W} height={2.6} fill="#0b090c" opacity={0.55} />
                                ))}
                            </g>
                            {/* the fretboard lies on top of the body */}
                            <rect
                                x={fretX(bodyBelow) - 1}
                                y={rowY(5) - 10}
                                width={(neckFrets - bodyBelow) * FRET_W + 3}
                                height={140}
                                fill="var(--panel)"
                            />
                            {[0, ...frets].map((i) => (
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
                            {MARKERS.filter((marker) => marker <= neckFrets).map((marker) =>
                                // the outline only shows where a marker sits on the body; the acoustic has diamond inlays
                                (marker % 12 === 0 ? [-5, 5] : [0]).map((dx) => (
                                    <path
                                        key={`${marker}${dx}`}
                                        className="fretboard-marker"
                                        transform={`translate(${cxHelper(marker) + dx} ${MARKER_Y})`}
                                        d={guitar === 'acoustic' ? 'M0,-4.5 L3.8,0 0,4.5 -3.8,0Z' : 'M-3,0 a3,3 0 1 0 6,0 a3,3 0 1 0 -6,0'}
                                    />
                                )))}
                        </g>
                    </g>
                    {/* the strings stay put while the neck slides under them */}
                    {TUNING.map((name, string) => (
                        <g key={string}>
                            <line
                                x1={NUT_X}
                                x2={fretX(SHOWN)}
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
                    <g clipPath="url(#neck-view)">
                        <g className="fretboard-neck" style={slide}>
                            {TUNING.map((_, string) => frets.map((fret) => note(string, fret, cxHelper(fret))))}
                        </g>
                    </g>
                    {capo > 0 && (
                        <g>
                            <rect x={CAPO_X - 11} y={rowY(5) - 14} width={22} height={148} rx={11} fill="var(--capo)" />
                            <text className="fretboard-capo" x={CAPO_X} y={MARKER_Y}>{capo}</text>
                        </g>
                    )}
                    {/* the open strings, at the nut or on the capo */}
                    {TUNING.map((_, string) => note(string, capo, capo ? CAPO_X : NUT_X - 12))}
                </svg>
            </div>
        </Panel>
    )
}
       