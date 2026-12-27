/** Piano.tsx — a piano showing the picked scale, or every key plain, with the controls above it.
    Keys that are played go down, take the color of their hand, and light rises above them */
import { useEffect, useMemo, useRef, type PointerEvent } from 'react'

import type { ScaleExample } from '../../audio/useScaleExample'
import type { ChordTone } from '../../session/chordTones'
import { intervalsIn, keyFace, type Highlight } from '../../session/intervals'
import { keyNote, keyWalk } from '../../session/keyNotes'
import { noteName } from '../../session/noteName'
import { scaleOptions, type ScalePick } from '../../session/scalePick'
import type { WalkNote } from '../../session/scaleWalk'
import type { PitchClass, ScaleResponse } from '../../types'
import { FretboardBar } from './FretboardBar'
import { KeySelects, type KeyChoice } from './KeySelects'
import { backOf, blacks, BLACK_H, BLACK_W, KEY_H, KEY_W, SHOWN, whites } from './keyboard'
import { Boogie, PianoInside } from './PianoArt'
import { PianoScroll } from './PianoScroll'

const MIDDLE_C = 60
const EDGE = 18 // the dark frame above and below the keys
const RISE = { full: 190, simple: 122 } // how high the light goes; listen.css makes the room for it
const PRESS = 8 // how far a key goes down

interface Props {
  scale: ScaleResponse | null // null before there is a key, or when the scale could not be loaded
  keyChoice: KeyChoice
  keyPcs: PitchClass[]
  pick: ScalePick
  onPick: (pick: ScalePick) => void
  showBorrowed: boolean
  onShowBorrowed: (show: boolean) => void
  highlights: Highlight[]
  onHighlights: (highlights: Highlight[]) => void
  tones?: ChordTone[] // the chord the song is on, lit while it plays
  example: ScaleExample
  played: WalkNote[] // the keys held on a real keyboard
  simple: boolean // the simplified look: only the keys, no grand piano around them
}

export function Piano({ scale, keyChoice, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights, tones, example, played, simple }: Props) {
  const keyInfo = keyChoice.found
  const rise = simple ? RISE.simple : RISE.full
  const open = pick === 'none'
  const { down: sounding, hold, letGo, stop } = example
  // your own hands count for more than an example on the same key
  const down = useMemo(() => [...sounding.filter(({ midi }) => !played.some((key) => key.midi === midi)), ...played], [sounding, played])
  const pressed = new Map(down.map((note) => [note.midi, note.press]))

  /** A pressed key has its hand's color, and the finger to play it with in place of the interval. */
  const face = (midi: number) => {
    const press = pressed.get(midi)
    const { off, color, label } = keyFace(midi % 12, { scale, keyPcs, open, showBorrowed, highlights, tones })
    if (!press) return { off, color, label, y: 0 }
    return { off: false, color: `var(--${press.hand}-hand)`, label: press.finger ?? null, y: PRESS }
  }

  // an example of another scale would no longer match the keys
  useEffect(() => stop, [scale, stop])
  const walk = useMemo(() => (scale ? keyWalk(scale) : []), [scale])

  // a mouse holds a key down. A finger may be about to swipe the keys, so it plays once it has tapped
  const touched = useRef(false)
  const clicked = (midi: number) => keyNote(midi, { hand: 'right', clicked: true })
  const onKey = (midi: number) => ({
    onPointerDown: (e: PointerEvent) => {
      touched.current = e.pointerType === 'touch'
      if (touched.current || e.button !== 0) return
      hold(clicked(midi))
      const up = () => {
        letGo()
        removeEventListener('pointerup', up)
        removeEventListener('pointercancel', up)
      }
      addEventListener('pointerup', up)
      addEventListener('pointercancel', up)
    },
    onClick: () => {
      if (!touched.current) return
      hold(clicked(midi))
      letGo()
    },
  })

  return (
    <>
      {keyInfo ? (
        <FretboardBar
          title="Piano" keyChoice={keyChoice} scales={[['none', 'None'], ...scaleOptions(keyInfo.mode)]} keyMode={keyInfo.mode} pick={pick} onPick={onPick}
          hear={open ? undefined : { playing: example.playing, canPlay: scale !== null, onHear: example.playing ? stop : () => example.play(walk) }}
          highlights={highlights} available={scale ? intervalsIn(scale).map((i) => i.name) : []} onHighlights={onHighlights}
          hasBorrowed={scale?.pcs.some((pc) => !keyPcs.includes(pc)) ?? false} showBorrowed={showBorrowed} onShowBorrowed={onShowBorrowed}
        />
      ) : (
        <div className="caption-box">
          <h2>Piano</h2>
          <KeySelects {...keyChoice} />
          <p>or play a few chords, to see its scales</p>
        </div>
      )}
      <div className="piano-stage">
        {!simple && <PianoInside />}
        <PianoScroll down={down} simple={simple}>
          <svg style={{ width: `${(whites.length / SHOWN) * 100}%` }} viewBox={`0 ${-rise} ${whites.length * KEY_W} ${rise + KEY_H + EDGE}`} role="img" aria-label="Piano keys">
            <defs>
              {(['left', 'right'] as const).map((hand) => (
                <linearGradient key={hand} id={`light-${hand}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={-rise} style={{ color: `var(--${hand}-hand)` }}>
                  <stop offset="0" stopColor="currentColor" />
                  <stop offset=".35" stopColor="currentColor" stopOpacity=".62" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              ))}
              <linearGradient id="light-core" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={-rise * 0.62}>
                <stop offset="0" stopColor="#fff" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <filter id="light-soft" x="-60%" y="-10%" width="220%" height="120%"><feGaussianBlur stdDeviation="3" /></filter>
            </defs>
            {whites.map(({ midi, letter, x }) => {
              const { off, color, label, y } = face(midi)
              return (
                <g key={midi} className={off ? 'piano-white off' : 'piano-white'} transform={`translate(${x} ${y})`} {...onKey(midi)}>
                  <path d={`M1.5 ${-y}H${KEY_W - 1.5}V${KEY_H - 8}q0 8 -8 8H9.5q-8 0 -8 -8Z`} style={{ fill: color ?? undefined }} />
                  {!simple && <path className="piano-shine" d={`M7 ${4 - y}V${KEY_H - 13}`} />}
                  {!simple && <path className="piano-shade" d={`M${KEY_W - 6.5} ${4 - y}V${KEY_H - 11}`} />}
                  {label && <text className="piano-interval" x={KEY_W / 2} y={KEY_H - 52}>{label}</text>}
                  <text x={KEY_W / 2} y={KEY_H - 23}>{letter}</text>
                  {midi === MIDDLE_C && <text className="piano-middle" x={KEY_W / 2} y={KEY_H - 7}>middle</text>}
                </g>
              )
            })}
            {blacks.map(({ midi, x }) => {
              const { off, color, label, y } = face(midi)
              const pc = midi % 12
              const tone = tones?.find((t) => t.pc === pc)
              const name = tone ? tone.note.replaceAll('#', '♯').replaceAll('b', '♭')
                : scale && keyInfo && !off && (!open || color) ? noteName(pc, scale.root, scale.pcs, keyInfo.name) : null
              return (
                <g key={midi} className={`piano-black${off ? ' off' : ''}${color ? ' lit' : ''}`} transform={`translate(${x} ${y})`} {...onKey(midi)}>
                  {!simple && <path className="piano-shadow" d={`M6 0H${BLACK_W + 6}V${BLACK_H + 5 - y}H6Z`} />}
                  <path d={`M0 ${-2 - y}H${BLACK_W}V${BLACK_H - 8}q0 8 -8 8H8q-8 0 -8 -8Z`} style={{ fill: color ?? undefined }} />
                  <path className="piano-top" d={`M7 ${-y}H${BLACK_W - 7}V${BLACK_H - 26}q0 5 -5 5H12q-5 0 -5 -5Z`} />
                  {label && <text className="piano-interval" x={BLACK_W / 2} y={BLACK_H - 42}>{label}</text>}
                  {name && <text x={BLACK_W / 2} y={BLACK_H - 17}>{name}</text>}
                </g>
              )
            })}
            {down.map(({ midi, press }) => <Light key={midi} midi={midi} hand={press?.hand ?? 'right'} rise={rise} />)}
          </svg>
        </PianoScroll>
        {!simple && <Boogie />}
      </div>
    </>
  )
}

const SPARKS = [[0.2, 0.3, 2.6], [0.7, 0.5, 2.1], [0.82, 0.22, 2.3], [0.38, 0.7, 1.7]] // across, up, size

/** Light above a key that is down, dimming with its note. It never covers the key itself. */
function Light({ midi, hand, rise }: { midi: number; hand: 'left' | 'right'; rise: number }) {
  const { from, to } = backOf(midi)
  const width = to - from
  return (
    <g className="piano-light">
      <rect x={from + 2} y={-rise} width={width - 4} height={rise} fill={`url(#light-${hand})`} />
      <rect x={from + width * 0.27} y={-rise * 0.62} width={width * 0.46} height={rise * 0.62 - 4} fill="url(#light-core)" filter="url(#light-soft)" />
      {SPARKS.map(([across, up, r]) => <circle key={up} cx={from + across * width} cy={-up * rise} r={r} />)}
    </g>
  )
}
