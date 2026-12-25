/** ChordName.tsx — the big name of the chord playing now, with the note at the bottom of the shape on screen, like C/E */
import type { CSSProperties } from 'react'

interface Props {
  name: string
  basses: string[] // "/E" for each shape, or empty when its lowest note is the root
  at: number // the shape on screen
}

export function ChordName({ name, basses, at }: Props) {
  return (
    <p className="chord-name" style={{ '--letters': name.length } as CSSProperties}>
      {name}
      {/* all of them in one spot, so the arrows stay under the pointer when the name changes */}
      <span className="chord-bass">
        {[...new Set(basses)].map((bass) => <span key={bass} style={{ visibility: bass === basses[at] ? undefined : 'hidden' }}>{bass}</span>)}
      </span>
    </p>
  )
}
