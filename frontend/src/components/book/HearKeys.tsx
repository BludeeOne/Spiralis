/** HearKeys.tsx — a way to play a chord on the piano that you can click to hear, with the same play button under it as a fingering */
import { chordNotes } from '../../session/keyNotes'
import type { WalkNote } from '../../session/scaleWalk'
import type { KeyShape, PitchClass } from '../../types'
import { KeysPicture } from '../listen/ChordKeys'

interface Props {
  shape: KeyShape
  root: PitchClass
  onHear: (notes: WalkNote[]) => void
}

export function HearKeys({ shape, root, onHear }: Props) {
  return (
    <button type="button" className="hear-shape" onClick={() => onHear(chordNotes(shape))}>
      <KeysPicture shape={shape} root={root} />
      <span className="hear-shape-play">
        <svg viewBox="0 0 12 12" role="img" aria-label="Hear it"><path d="M2,0l10,6 -10,6Z" /></svg>
      </span>
    </button>
  )
}
