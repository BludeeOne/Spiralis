/** HearShape.tsx — a fingering you can click to hear, with a play button under it to say so */
import type { ComponentProps } from 'react'

import { strumNotes, type WalkNote } from '../../session/scaleWalk'
import { useTuning } from '../../session/tunings'
import { ChordDiagram } from './ChordDiagram'

interface Props extends ComponentProps<typeof ChordDiagram> {
  bass?: string // the chord's name when another note is at the bottom, "G/B"
  onHear: (notes: WalkNote[]) => void
}

export function HearShape({ bass, onHear, ...diagram }: Props) {
  const { strings } = useTuning()

  return (
    <button type="button" className="hear-shape" onClick={() => onHear(strumNotes(diagram.shape, strings, diagram.capo))}>
      <ChordDiagram {...diagram} />
      <span className="hear-shape-play">
        <svg viewBox="0 0 12 12" role="img" aria-label="Hear it"><path d="M2,0l10,6 -10,6Z" /></svg>
        {bass}
      </span>
    </button>
  )
}
