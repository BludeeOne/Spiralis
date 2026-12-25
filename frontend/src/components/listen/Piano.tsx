/** Piano.tsx — a piano showing the picked scale, or every key plain, with the controls above it */
import { intervalsIn, keyFace, type Highlight } from '../../session/intervals'
import { noteName } from '../../session/noteName'
import { scaleOptions, type ScalePick } from '../../session/scalePick'
import type { KeyInfo, PitchClass, ScaleResponse } from '../../types'
import { FretboardBar } from './FretboardBar'
import { blacks, BLACK_H, BLACK_W, KEY_H, KEY_W, SHOWN, whites } from './keyboard'
import { PianoScroll } from './PianoScroll'

const MIDDLE_C = 60
const EDGE = 18 // the dark frame above and below the keys

interface Props {
  scale: ScaleResponse | null // null before there is a key, or when the scale could not be loaded
  keyInfo: KeyInfo | null
  keyPcs: PitchClass[]
  pick: ScalePick
  onPick: (pick: ScalePick) => void
  showBorrowed: boolean
  onShowBorrowed: (show: boolean) => void
  highlights: Highlight[]
  onHighlights: (highlights: Highlight[]) => void
}

export function Piano({ scale, keyInfo, keyPcs, pick, onPick, showBorrowed, onShowBorrowed, highlights, onHighlights }: Props) {
  const open = pick === 'none'
  const face = (midi: number) => keyFace(midi % 12, { scale, keyPcs, open, showBorrowed, highlights })

  return (
    <>
      {keyInfo ? (
        <FretboardBar
          title="Piano" scales={[['none', 'None'], ...scaleOptions(keyInfo.mode)]} keyMode={keyInfo.mode} pick={pick} onPick={onPick}
          highlights={highlights} available={scale ? intervalsIn(scale).map((i) => i.name) : []} onHighlights={onHighlights}
          hasBorrowed={scale?.pcs.some((pc) => !keyPcs.includes(pc)) ?? false} showBorrowed={showBorrowed} onShowBorrowed={onShowBorrowed}
        />
      ) : (
        <div className="caption-box">
          <h2>Piano</h2>
          <p>Scales appear once a key is found</p>
        </div>
      )}
      <PianoScroll>
        <svg style={{ width: `${(whites.length / SHOWN) * 100}%` }} viewBox={`0 ${-EDGE} ${whites.length * KEY_W} ${KEY_H + 2 * EDGE}`} role="img" aria-label="Piano keys">
          {whites.map(({ midi, letter, x }) => {
            const { off, color, label } = face(midi)
            return (
              <g key={midi} className={off ? 'piano-white off' : 'piano-white'} transform={`translate(${x} 0)`}>
                <path d={`M1.5 0H${KEY_W - 1.5}V${KEY_H - 8}q0 8 -8 8H9.5q-8 0 -8 -8Z`} style={{ fill: color ?? undefined }} />
                {label && <text className="piano-interval" x={KEY_W / 2} y={KEY_H - 52}>{label}</text>}
                <text x={KEY_W / 2} y={KEY_H - 23}>{letter}</text>
                {midi === MIDDLE_C && <text className="piano-middle" x={KEY_W / 2} y={KEY_H - 7}>middle</text>}
              </g>
            )
          })}
          {blacks.map(({ midi, x }) => {
            const { off, color, label } = face(midi)
            const pc = midi % 12
            const named = scale && keyInfo && !off && (!open || color)
            return (
              <g key={midi} className={`piano-black${off ? ' off' : ''}${color ? ' lit' : ''}`} transform={`translate(${x} 0)`}>
                <path d={`M0 -2H${BLACK_W}V${BLACK_H - 8}q0 8 -8 8H8q-8 0 -8 -8Z`} style={{ fill: color ?? undefined }} />
                <path className="piano-top" d={`M7 0H${BLACK_W - 7}V${BLACK_H - 26}q0 5 -5 5H12q-5 0 -5 -5Z`} />
                {label && <text className="piano-interval" x={BLACK_W / 2} y={BLACK_H - 42}>{label}</text>}
                {named && <text x={BLACK_W / 2} y={BLACK_H - 17}>{noteName(pc, scale.root, scale.pcs, keyInfo.name)}</text>}
              </g>
            )
          })}
        </svg>
      </PianoScroll>
    </>
  )
}
