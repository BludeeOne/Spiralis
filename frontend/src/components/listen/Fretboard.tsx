/* Fretboard.tsx - shows the user different fingerings of their scales, with the controls above it */

 
import { useEffect, useMemo } from 'react'

import type { ScaleExample } from '../../audio/useScaleExample'
import { GUITARS, type GuitarName } from '../../session/guitars'
import { intervalsIn, type Interval } from '../../session/intervals'
import type { ScalePick } from '../../session/scalePick'
import { OPEN_STRINGS, scaleWalk } from '../../session/scaleWalk'
import type { PitchClass, ScaleResponse } from "../../types"
import { AcousticBody } from './AcousticBody'
import { Burst } from './Burst'
import { ElectricBody } from './ElectricBody'
import { FretboardBar } from './FretboardBar'
import { Headstock } from './Headstock'
import { BRIDGE_X, EDGE_X, FRET_W, fretX, NECK_H, NECK_TOP, NUT_X, rowY, SHOWN, TUNING, VIEW, VIEW_BOX } from './neck'
import { Shout } from './Shout'
import { Strings } from './Strings'


const TUNING_PCS = OPEN_STRINGS.map((midi) => midi % 12) // gonna need to change for other tunings
const cxHelper = (fret: number) => fretX(fret - 0.5) //so its inbeteen frets
const CAPO_X = NUT_X - 6 // middle of the drawn capo, the open notes sit on it
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24] // fret markers
const OPEN_X = NUT_X - 18
const LETTER_X = 0
const HIT = 'M27.9 -1.0L15.1 4.7L21.5 17.1L8.9 12.1L7.3 26.4L-2.2 14.4L-14.2 24.9L-12.1 9.4L-26.4 7.4L-15.9 -0.3L-27.3 -7.6L-11.6 -10.0L-14.5 -23.2L-2.3 -14.4L3.1 -26.7L8.1 -12.5L18.6 -15.2L15.2 -4.2Z' // the little burst behind a played note
// barely visible wood grain along the acoustic's neck
const GRAIN = Array.from({ length: 11 }, (_, i) => {
    const y = 15.4 + i * 12.6
    return `M${NUT_X + 2} ${y}C${340 + i * 11} ${y - 7 + i * 0.6} ${760 - i * 17} ${y + 9 - i * 0.6} ${fretX(20)} ${y + 1}`
})
const INK = 'var(--ink)'

interface Props {
    data: ScaleResponse | null // null when the scale could not be loaded
    keyMode: string
    keyPcs: PitchClass[]
    pick: ScalePick
    onPick: (pick: ScalePick) => void
    showBorrowed: boolean
    onShowBorrowed: (show: boolean) => void
    highlights: Interval[]
    onHighlights: (highlights: Interval[]) => void
    guitar: GuitarName
    capo: number // 0 is no capo
    onCapo: (capo: number) => void
    leftHanded: boolean
    example: ScaleExample
}

export function Fretboard({
    data, keyMode, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights,
    guitar, capo, onCapo, leftHanded, example,
}: Props) {
    // notes of the picked scale that the key doesn't have, like Eb in C Dorian
    const isBorrowed = (pc: PitchClass) => !keyPcs.includes(pc)
    const { frets: neckFrets } = GUITARS[guitar]
    const frets = Array.from({ length: neckFrets }, (_, i) => i + 1)

    const openX = capo ? CAPO_X : OPEN_X
    const neckEnd = fretX(neckFrets)
    // the acoustic's bridge is always off the picture
    const bridge = guitar === 'electric' ? neckEnd + BRIDGE_X : Infinity

    // the neck is drawn from its nut and slides left until the capo's fret is where the nut was
    const slide = { transform: `translateX(${-capo * FRET_W}px)` }

    // an example of another scale, or in another spot, would no longer match the picture
    const { stop } = example
    useEffect(() => stop, [data, guitar, capo, stop])

    // made again when the picture changes, so notes played before that no longer count
    const walk = useMemo(
        () => (data ? scaleWalk(data, capo, Math.min(SHOWN, neckFrets - capo)) : []),
        [data, capo, neckFrets],
    )

    const pcAt = (string: number, fret: number) => (TUNING_PCS[string] + fret) % 12

    const intervals = data ? intervalsIn(data) : []
    const litAt = (pc: PitchClass) => intervals.find((i) => i.pc === pc && highlights.includes(i.name))

    const dotColor = (pc: PitchClass) => {
        if (pc === data?.root) return 'var(--gold)'
        return isBorrowed(pc) ? 'var(--coral)' : '#fff6e2'
    }

    const note = (string: number, fret: number, x: number) => {
        const pc = pcAt(string, fret)
        if (!data?.pcs.includes(pc)) return null
        const lit = litAt(pc)
        const played = walk.some((n) => n.string === string && n.fret === fret && example.played.includes(n))
        const open = fret === capo && x < fretX(0)
        // a hidden note still shows for the moment the example plays it; the capo's fret and those behind it can't be played
        const hidden = (isBorrowed(pc) && !showBorrowed) || (fret <= capo && !open)
        const litBorrowed = lit && isBorrowed(pc)
        return (
            <g
                key={`${string}-${fret}`}
                className={`fretboard-note${hidden ? ' hidden' : ''}${played ? ' played' : ''}`}
            >
                <circle
                    cx={x}
                    cy={rowY(string)}
                    r={lit ? 9.6 : open ? 7.4 : 8.9}
                    fill={lit?.color ?? dotColor(pc)}
                    stroke={litBorrowed ? 'var(--coral)' : INK}
                    strokeWidth={litBorrowed ? 3 : 2.3}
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
        <>
            <FretboardBar
                keyMode={keyMode} pick={pick} onPick={onPick}
                playing={example.playing} canPlay={data !== null} onHear={example.playing ? stop : () => example.play(walk)}
                highlights={highlights} available={intervals.map((i) => i.name)} onHighlights={onHighlights}
                maxCapo={GUITARS[guitar].maxCapo} capo={capo} onCapo={onCapo}
                hasBorrowed={data?.pcs.some(isBorrowed) ?? false} showBorrowed={showBorrowed} onShowBorrowed={onShowBorrowed}
            />
            <div className="neck-space">
                <svg viewBox={VIEW_BOX} className={`fretboard${leftHanded ? ' left-handed' : ''}`}>
                    <defs>
                        <linearGradient id="body-gloss" gradientUnits="userSpaceOnUse" x1="-600" y1="-260" x2="100" y2="360">
                            <stop offset="0" stopColor="#fff" stopOpacity=".2" />
                            <stop offset=".3" stopColor="#b9aef4" stopOpacity=".07" />
                            <stop offset=".55" stopColor="#fff" stopOpacity="0" />
                            <stop offset=".8" stopColor="#b9aef4" stopOpacity=".1" />
                            <stop offset="1" stopColor="#fff" stopOpacity="0" />
                        </linearGradient>
                        {/* from just past the nut to the bridge, sliding along with the neck */}
                        <clipPath id="string-ends">
                            <rect
                                className="fretboard-neck" style={slide}
                                x={NUT_X - 34} y={VIEW.y} width={Math.min(bridge, neckEnd + EDGE_X) - NUT_X + 34} height={VIEW.height}
                            />
                        </clipPath>
                    </defs>
                    <g transform="rotate(-2.6 338 82)">
                        {guitar === 'electric' && <Burst />}
                        <g className="fretboard-neck" style={slide}>
                            <rect x={NUT_X} y={NECK_TOP + 8} width={neckEnd - NUT_X + 5} height={NECK_H} fill={INK} />
                            <g transform={`translate(${neckEnd} 0)`} aria-hidden="true">
                                {guitar === 'acoustic' ? <AcousticBody /> : <ElectricBody />}
                                {TUNING.map((_, string) => (
                                    <rect key={string} y={rowY(string) + 0.5} width={Math.min(bridge - neckEnd, EDGE_X)} height={3.3} fill="#0b090c" opacity={0.5} />
                                ))}
                            </g>
                            <Headstock guitar={guitar} />
                            <rect className="fretboard-wood" x={NUT_X} y={NECK_TOP} width={neckEnd - NUT_X} height={NECK_H} />
                            <rect x={NUT_X} y={NECK_TOP + 1} width={neckEnd - NUT_X} height={3.6} fill="var(--neck-edge)" />
                            {guitar === 'acoustic' && GRAIN.map((d, i) => (
                                <path key={d} d={d} fill="none" stroke="#24100a" strokeWidth={1.2 + (i % 3) * 0.5} />
                            ))}
                            {MARKERS.filter((marker) => marker <= neckFrets).map((marker) =>
                                (marker % 12 === 0 ? [-24, 24] : [0]).map((dy) => (
                                    <path
                                        key={`${marker}${dy}`}
                                        transform={`translate(${cxHelper(marker)} ${rowY(2.5) + dy})`}
                                        d="M0,-12 L12,0 0,12 -12,0Z"
                                        fill="var(--inlay)"
                                    />
                                )))}
                            {frets.map((i) => (
                                <path key={i} d={`M${fretX(i)} ${NECK_TOP + 4}V${NECK_TOP + NECK_H - 2}`} stroke="var(--fret)" strokeWidth={2.2} />
                            ))}
                        </g>
                        {/* the strings stay put while the neck slides under them */}
                        <g clipPath="url(#string-ends)">
                            <Strings played={example.played} hushed={example.hushed} capo={capo} bridge={bridge - capo * FRET_W} />
                        </g>
                        {example.played.map((n, i) => (
                            <g key={i} transform={`translate(${n.fret === capo ? openX : cxHelper(n.fret - capo)} ${rowY(n.string)}) rotate(${((i * 37) % 60) - 30})`}>
                                <g className="fretboard-hit" stroke={INK} strokeWidth={2.8} strokeLinejoin="round">
                                    <path d={HIT} fill={i % 2 ? '#fff3dc' : 'var(--gold)'} />
                                    <path d={HIT} fill={i % 2 ? 'var(--gold)' : '#d3202f'} stroke="none" transform="scale(.72)" />
                                </g>
                            </g>
                        ))}
                        <g className="fretboard-neck" style={slide}>
                            <rect x={NUT_X - 3.5} y={NECK_TOP - 1} width={7.4} height={NECK_H + 2} fill="#fff6e2" stroke={INK} strokeWidth={2.3} />
                            {TUNING.map((_, string) => frets.map((fret) => note(string, fret, cxHelper(fret))))}
                        </g>
                        {TUNING.map((name, string) => (
                            <text key={string} className="fretboard-letter" x={LETTER_X} y={rowY(string)}>{name}</text>
                        ))}
                        {capo > 0 && (
                            <g>
                                <rect x={CAPO_X - 11} y={NECK_TOP - 5} width={22} height={NECK_H + 10} rx={11} fill="var(--capo)" stroke={INK} strokeWidth={2.6} />
                                <text className="fretboard-capo" x={CAPO_X} y={NECK_TOP + NECK_H + 16}>{capo}</text>
                            </g>
                        )}
                        {/* the open strings, by the nut or on the capo */}
                        {TUNING.map((_, string) => note(string, capo, openX))}
                    </g>
                </svg>
                <Shout guitar={guitar} hidden={capo > 0} leftHanded={leftHanded} />
            </div>
        </>
    )
}
