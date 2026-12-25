/* Fretboard.tsx - shows the user different fingerings of their scales, with the controls above it */

 
import { useEffect, useMemo, type ReactNode } from 'react'

import type { ScaleExample } from '../../audio/useScaleExample'
import type { ChordTone } from '../../session/chordTones'
import { GUITARS, type GuitarName } from '../../session/guitars'
import { intervalsIn, ROOT, type Highlight } from '../../session/intervals'
import { scaleOptions, type ScalePick } from '../../session/scalePick'
import { OPEN_STRINGS, scaleWalk, type WalkNote } from '../../session/scaleWalk'
import { usePhone } from '../../session/usePhone'
import type { PitchClass, ScaleResponse } from "../../types"
import { Burst } from './Burst'
import { FretboardBar } from './FretboardBar'
import { GuitarArt } from './GuitarArt'
import type { KeyChoice } from './KeySelects'
import { BRIDGE_X, EDGE_X, FRET_W, fretX, FULL, NUT_X, PHONE, PHONE_PLAIN, PLAIN, rowY, SHOWN, TUNING } from './neck'
import { LetterStrip, PhoneBoard } from './PhoneNeck'
import { useNeckFollow } from './useNeckFollow'
import { Shout } from './Shout'
import { Strings } from './Strings'


const TUNING_PCS = OPEN_STRINGS.map((midi) => midi % 12) // gonna need to change for other tunings
const cxHelper = (fret: number) => fretX(fret - 0.5) //so its inbeteen frets
const CAPO_X = NUT_X - 6 // middle of the drawn capo, the open notes sit on it
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24] // fret markers
const OPEN_X = NUT_X - 18
const LETTER_X = 0
const BURST_STRETCH = 1.95 // on a phone, where the neck is taller
const HIT = 'M27.9 -1.0L15.1 4.7L21.5 17.1L8.9 12.1L7.3 26.4L-2.2 14.4L-14.2 24.9L-12.1 9.4L-26.4 7.4L-15.9 -0.3L-27.3 -7.6L-11.6 -10.0L-14.5 -23.2L-2.3 -14.4L3.1 -26.7L8.1 -12.5L18.6 -15.2L15.2 -4.2Z' // the little burst behind a played note
const INK = 'var(--ink)'

interface Props {
    data: ScaleResponse | null // null when the scale could not be loaded
    keyChoice: KeyChoice
    keyMode: string
    keyPcs: PitchClass[]
    pick: ScalePick
    onPick: (pick: ScalePick) => void
    showBorrowed: boolean
    onShowBorrowed: (show: boolean) => void
    highlights: Highlight[]
    onHighlights: (highlights: Highlight[]) => void
    tones?: ChordTone[] // the chord the song is on: its notes are lit instead of the highlights
    guitar: GuitarName
    capo: number // 0 is no capo
    onCapo: (capo: number) => void
    leftHanded: boolean
    simple: boolean // the simplified look: no guitar drawn around the neck
    example: ScaleExample
    picked: WalkNote | null // the single note the mic hears, on a phone
    children?: ReactNode // more controls for the bar
}

export function Fretboard({
    data, keyChoice, keyMode, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights, tones,
    guitar, capo, onCapo, leftHanded, simple, example, picked, children,
}: Props) {
    // notes of the picked scale that the key doesn't have, like Eb in C Dorian
    const isBorrowed = (pc: PitchClass) => !keyPcs.includes(pc)
    const { frets: neckFrets } = GUITARS[guitar]
    const frets = Array.from({ length: neckFrets }, (_, i) => i + 1)

    const phone = usePhone()
    const look = phone ? (simple ? PHONE_PLAIN : PHONE) : simple ? PLAIN : FULL
    const y = (string: number) => rowY(string, look.gap)
    const openX = capo ? CAPO_X : OPEN_X
    const neckEnd = fretX(neckFrets)
    // the acoustic's bridge is always off the picture, and the simplified look has none
    const bridge = guitar === 'electric' && !simple ? neckEnd + BRIDGE_X : Infinity
    const stringStart = simple || phone ? NUT_X : NUT_X - 34 // they run on over the headstock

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

    const latest = example.played.at(-1)
    const neckSpace = useNeckFollow(latest && walk.includes(latest) ? latest : picked ?? undefined, capo, leftHanded)

    const pcAt = (string: number, fret: number) => (TUNING_PCS[string] + fret) % 12

    const intervals = data ? intervalsIn(data) : []
    const litAt = (pc: PitchClass) => tones ? tones.find((t) => t.pc === pc) : intervals.find((i) => i.pc === pc && highlights.includes(i.name))

    const dotColor = (pc: PitchClass) => {
        if (!tones && pc === data?.root && highlights.includes(ROOT.name)) return ROOT.color
        return isBorrowed(pc) ? 'var(--coral)' : '#fff6e2'
    }

    const note = (string: number, fret: number, x: number) => {
        const pc = pcAt(string, fret)
        const lit = litAt(pc)
        const inChord = tones !== undefined && lit !== undefined
        if (!inChord && !data?.pcs.includes(pc)) return null
        const played = walk.some((n) => n.string === string && n.fret === fret && example.played.includes(n))
        const open = fret === capo && x < fretX(0)
        // a hidden note still shows for the moment the example plays it;
        // the capo's fret and those behind it can't be played, and the simplified neck ends at the last whole fret
        const hidden = (isBorrowed(pc) && !showBorrowed && !inChord) || (fret <= capo && !open) || (simple && fret > capo + SHOWN)
        const litBorrowed = lit && !inChord && isBorrowed(pc)
        return (
            <g
                key={`${string}-${fret}`}
                className={`fretboard-note${hidden ? ' hidden' : tones && !lit ? ' dim' : ''}${played ? ' played' : ''}`}
            >
                <g transform={`translate(${x} ${y(string)}) scale(${open ? look.openDots : look.dots})`}>
                    <circle
                        r={lit ? 9.6 : open ? 7.4 : 8.9}
                        fill={lit?.color ?? dotColor(pc)}
                        stroke={litBorrowed ? 'var(--coral)' : INK}
                        strokeWidth={litBorrowed ? 3 : 2.3}
                    />
                    {lit && <text className={`fretboard-interval${lit.label.length > 2 ? ' long' : ''}`}>{lit.label}</text>}
                </g>
            </g>
        )
    }

    return (
        <>
            <FretboardBar
                title="Fretboard" keyChoice={keyChoice} scales={scaleOptions(keyMode)} keyMode={keyMode} pick={pick} onPick={onPick}
                hear={{ playing: example.playing, canPlay: data !== null, onHear: example.playing ? stop : () => example.play(walk) }}
                highlights={highlights} available={intervals.map((i) => i.name)} onHighlights={onHighlights}
                capo={{ fret: capo, max: GUITARS[guitar].maxCapo, onCapo }}
                hasBorrowed={data?.pcs.some(isBorrowed) ?? false} showBorrowed={showBorrowed} onShowBorrowed={onShowBorrowed}
            >
                {children}
            </FretboardBar>
            <div ref={neckSpace} className="neck-space">
                <svg viewBox={look.viewBox} className={`fretboard${leftHanded ? ' left-handed' : ''}`}>
                    <defs>
                        {/* from just past the nut to the bridge, sliding along with the neck */}
                        <clipPath id="string-ends">
                            <rect
                                className="fretboard-neck" style={slide}
                                x={stringStart} y={-100} width={Math.min(bridge, neckEnd + EDGE_X) - stringStart} height={360}
                            />
                        </clipPath>
                    </defs>
                    <g transform={simple || phone ? undefined : 'rotate(-2.6 338 82)'}>
                        {!simple && guitar === 'electric' && (phone ? (
                            <g transform={`translate(0 ${y(2.5)}) scale(1 ${BURST_STRETCH}) translate(0 ${-y(2.5)})`}><Burst stretch={BURST_STRETCH} /></g>
                        ) : <Burst />)}
                        <g className="fretboard-neck" style={slide}>
                            {!simple && (phone ? <PhoneBoard /> : <GuitarArt guitar={guitar} />)}
                            {MARKERS.filter((marker) => marker <= neckFrets).map((marker) =>
                                (marker % 12 === 0 ? [-look.gap, look.gap] : [0]).map((dy) => (
                                    <path
                                        key={`${marker}${dy}`}
                                        transform={`translate(${cxHelper(marker)} ${y(2.5) + dy})`}
                                        d="M0,-12 L12,0 0,12 -12,0Z"
                                        fill="var(--inlay)"
                                    />
                                )))}
                            {frets.map((i) => (
                                <path key={i} d={`M${fretX(i)} ${look.top + 4}V${look.top + look.height - 2}`} stroke="var(--fret)" strokeWidth={simple ? 1.2 : 2.2} />
                            ))}
                        </g>
                        {/* the strings stay put while the neck slides under them */}
                        <g clipPath="url(#string-ends)">
                            <Strings key={look.gap} played={example.played} hushed={example.hushed} capo={capo} gap={look.gap} thickness={look.strings} bridge={bridge - capo * FRET_W} />
                        </g>
                        {example.played.map((n, i) => (
                            <g key={i} transform={`translate(${n.fret === capo ? openX : cxHelper(n.fret - capo)} ${y(n.string)}) rotate(${((i * 37) % 60) - 30}) scale(${look.dots})`}>
                                {simple ? (
                                    <circle className="fretboard-hit" r={15.7} fill="none" stroke="var(--gold)" strokeWidth={3} />
                                ) : (
                                    <g className="fretboard-hit" stroke={INK} strokeWidth={2.8} strokeLinejoin="round">
                                        <path d={HIT} fill={i % 2 ? '#fff3dc' : 'var(--gold)'} />
                                        <path d={HIT} fill={i % 2 ? 'var(--gold)' : '#d3202f'} stroke="none" transform="scale(.72)" />
                                    </g>
                                )}
                            </g>
                        ))}
                        <g className="fretboard-neck" style={slide}>
                            <rect x={NUT_X - 3.5} y={look.top - 1} width={7.4} height={look.height + 2} fill="#fff6e2" stroke={INK} strokeWidth={2.3} />
                            {TUNING.map((_, string) => frets.map((fret) => note(string, fret, cxHelper(fret))))}
                        </g>
                        {phone && !simple && <LetterStrip guitar={guitar} />}
                        {TUNING.map((name, string) => (
                            <text key={string} className="fretboard-letter" x={phone ? LETTER_X - 7 : LETTER_X} y={y(string)}>{name}</text>
                        ))}
                        {capo > 0 && (
                            <g>
                                <rect x={CAPO_X - 11} y={look.top - 5} width={22} height={look.height + 10} rx={11} fill="var(--capo)" stroke={INK} strokeWidth={2.6} />
                                <text className="fretboard-capo" x={CAPO_X} y={look.top + look.height + 16}>{capo}</text>
                            </g>
                        )}
                        {/* the open strings, by the nut or on the capo */}
                        {TUNING.map((_, string) => note(string, capo, openX))}
                        {picked && (
                            <g transform={`translate(${picked.fret === capo ? openX : cxHelper(picked.fret - capo)} ${y(picked.string)}) scale(${picked.fret === capo ? look.openDots : look.dots})`}>
                                <circle r={11.4} fill={INK} />
                                <circle r={9.6} fill="var(--picked)" stroke="#fff6e2" strokeWidth={1.8} />
                            </g>
                        )}
                    </g>
                </svg>
                {!simple && <Shout guitar={guitar} hidden={capo > 0 || (phone && tones !== undefined)} leftHanded={leftHanded} />}
            </div>
        </>
    )
}
