/** ChordKeys.tsx — a chord on the piano, one way to play it at a time, with arrows to the others. Click it to hear it */
import { chordNotes } from '../../session/keyNotes'
import type { WalkNote } from '../../session/scaleWalk'
import type { KeyNote, KeyShape, PitchClass } from '../../types'
import { blacks, whites } from './keyboard'

// drawn smaller than the piano below, so it has its own measures
const W = 29
const H = 92
const BLACK = { w: 18, h: 54 }
const DOT = 12.4
const BLACK_DOT = 10.6
const TOP = 2

const whiteBelow = (midi: number) => whites.findLastIndex((key) => key.midi <= midi)
const NAMES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B']

/** Only the part of the piano the chord uses, so a bigger chord gets a longer picture. */
export function KeysPicture({ shape: { left, right }, root }: { shape: KeyShape; root: PitchClass }) {
  const notes = [...left, ...right]
  const first = whiteBelow(notes[0].midi)
  const lastMidi = notes[notes.length - 1].midi
  const last = whites.findIndex((key) => key.midi >= lastMidi)
  const shown = whites.slice(first, last + 1)
  const width = shown.length * W + 2

  const whiteX = (midi: number) => 1 + (whiteBelow(midi) - first) * W
  const isBlack = (midi: number) => blacks.some((key) => key.midi === midi)
  const centerX = (midi: number) => whiteX(midi) + (isBlack(midi) ? W : W / 2)

  const hand = (played: KeyNote[], name: string) => {
    if (!played.length) return null
    const from = whiteX(played[0].midi) + (isBlack(played[0].midi) ? W - BLACK.w / 2 : 2)
    const to = whiteX(played[played.length - 1].midi) + W + (isBlack(played[played.length - 1].midi) ? BLACK.w / 2 : -2)
    return (
      <g className="chord-keys-hand">
        <path d={`M${from} ${TOP + H + 7}v5H${to}v-5`} />
        <text x={(from + to) / 2} y={TOP + H + 27}>{name}</text>
      </g>
    )
  }
  const say = (played: KeyNote[]) => played.map(({ midi, finger }) => `${NAMES[midi % 12]} ${finger}`).join(', ')

  return (
    <svg className="chord-keys" viewBox={`0 0 ${width} ${TOP + H + 32}`} style={{ width }} role="img"
      aria-label={`Keys and fingers. ${left.length ? `Left hand: ${say(left)}. ` : ''}Right hand: ${say(right)}`}>
      {shown.map(({ midi }) => <rect key={midi} className="chord-keys-white" x={whiteX(midi)} y={TOP} width={W} height={H} rx={2} />)}
      {blacks.filter(({ midi }) => midi > shown[0].midi && midi < shown[shown.length - 1].midi).map(({ midi }) => (
        <rect key={midi} className="chord-keys-black" x={centerX(midi) - BLACK.w / 2} y={TOP} width={BLACK.w} height={BLACK.h} rx={1.5} />
      ))}
      {notes.map(({ midi, finger }) => (
        // the roots are filled in, the other notes are rings
        <g key={midi} className={midi % 12 === root ? 'chord-diagram-dot root' : 'chord-diagram-dot'}
          transform={`translate(${centerX(midi)} ${isBlack(midi) ? TOP + BLACK.h - BLACK_DOT - 1 : TOP + H - DOT - 6})`}>
          <circle r={isBlack(midi) ? BLACK_DOT : DOT} />
          <text className="chord-diagram-finger" y={0.5}>{finger}</text>
        </g>
      ))}
      {hand(left, 'Left hand')}
      {hand(right, 'Right hand')}
    </svg>
  )
}

interface Props {
  shapes: KeyShape[]
  at: number
  onAt: (at: number) => void
  root: PitchClass
  name: string
  onHear: (notes: WalkNote[]) => void
}

export function ChordKeys({ shapes, at, onAt, root, name, onHear }: Props) {
  const shape = shapes[at]
  if (!shape) return <div className="chord-turn" />

  return (
    <div className="chord-turn">
      <button type="button" onClick={() => onAt(at - 1)} disabled={at === 0} aria-label={`Easier ${name}`}>←</button>
      <button type="button" className="chord-keys-hear" title="Hear it" onClick={() => onHear(chordNotes(shape))}>
        <KeysPicture key={at} shape={shape} root={root} />
      </button>
      <button type="button" onClick={() => onAt(at + 1)} disabled={at === shapes.length - 1} aria-label={`Fuller ${name}`}>→</button>
    </div>
  )
}
