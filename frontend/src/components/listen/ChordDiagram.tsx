/** ChordDiagram.tsx — one way to finger a chord, drawn like a chord book: low E on the left, nut on top. Flipped for a left-handed guitar */
import { barres, FRETS_SHOWN, topFret } from '../../session/chordShape'
import type { ChordTone } from '../../session/chordTones'
import { useTuning } from '../../session/tunings'
import type { ChordShape, PitchClass } from '../../types'

const TOP = 30 // where the nut is
const FRET_H = 25
const stringX = (string: number) => 26 + string * 22
const LEFT = stringX(0)
const RIGHT = stringX(5)

interface Props {
  shape: ChordShape
  root: PitchClass // of the sounding chord
  capo: number // 0 is no capo
  leftHanded: boolean
  tones?: ChordTone[] // gives every dot the color of its note, instead of filling in the roots
}

export function ChordDiagram({ shape, root, capo, leftHanded, tones }: Props) {
  const { name: tuning, strings, letters } = useTuning()
  const { frets, fingers } = shape
  const first = topFret(shape)
  // a shape further up the neck doesn't touch the capo
  const grid = TOP + (capo && first > 1 ? 9 : 0)
  const lineY = (i: number) => grid + i * FRET_H
  const dotY = (fret: number) => lineY(fret - first + 0.5)
  const markY = TOP - (capo ? 22 : 14)

  const named = tuning !== 'standard' // most people know those strings

  const label = frets.map((fret) => fret ?? 'x').join(' ')

  return (
    <svg className={`chord-diagram${leftHanded ? ' left-handed' : ''}`} viewBox={named ? '0 -14 160 156' : '0 0 160 142'} role="img"
      aria-label={`Frets from the lowest string: ${label}${named ? `, tuned ${letters.join(' ')}` : ''}${capo ? `, counted from the capo on fret ${capo}` : ''}`}>
      {Array.from({ length: FRETS_SHOWN + 1 }, (_, i) => (
        <line key={i} x1={LEFT} x2={RIGHT} y1={lineY(i)} y2={lineY(i)} stroke="var(--muted)" />
      ))}
      {frets.map((_, string) => (
        <line key={string} x1={stringX(string)} x2={stringX(string)} y1={lineY(0)} y2={lineY(FRETS_SHOWN)}
          stroke="var(--muted)" strokeWidth={1.9 - string * 0.18} />
      ))}

      {named && letters.map((letter, string) => <text key={string} x={stringX(string)} y={-6}>{letter}</text>)}

      {capo > 0 ? (
        <>
          <rect x={LEFT - 9} y={TOP - 13} width={RIGHT - LEFT + 18} height={14} rx={7} fill="var(--capo)" />
          <text className="chord-diagram-capo" x={stringX(2.5)} y={TOP - 6}>{capo}</text>
        </>
      ) : first === 1 && (
        <rect x={LEFT - 1} y={TOP - 4} width={RIGHT - LEFT + 2} height={5} rx={1} fill="var(--text)" />
      )}
      {first > 1 && <text x={LEFT - 16} y={dotY(first)}>{first}</text>}

      {barres(shape).map(({ fret, from, to }) => (
        <line key={from} x1={stringX(from)} x2={stringX(to)} y1={dotY(fret)} y2={dotY(fret)}
          stroke={tones ? 'var(--muted)' : 'currentColor'} strokeWidth={7} opacity={0.45} />
      ))}
      {frets.map((fret, string) => {
        const x = stringX(string)
        if (fret === null) {
          return <path key={string} d={`M${x - 3.5},${markY - 3.5}l7,7m0,-7l-7,7`} stroke="var(--muted)" strokeWidth={1.6} />
        }
        // the roots are filled in, the other notes are rings
        const pc = (strings[string] + capo + fret) % 12
        const filled = tones || pc === root ? ' root' : ''
        const color = tones?.find((tone) => tone.pc === pc)?.color
        return fret === 0 ? (
          <circle key={string} className={`chord-diagram-open${filled}`} cx={x} cy={markY} r={4} style={{ color }} />
        ) : (
          <g key={string} className={`chord-diagram-dot${filled}`} style={{ color }}>
            <circle cx={x} cy={dotY(fret)} r={9} />
            <text className="chord-diagram-finger" x={x} y={dotY(fret) + 0.5}>{fingers[string]}</text>
          </g>
        )
      })}
    </svg>
  )
}
