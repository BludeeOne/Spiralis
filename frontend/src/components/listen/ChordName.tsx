/** ChordName.tsx — the big name of the chord playing now, with the note at the bottom of the shape on screen, like C/E */
import type { CSSProperties } from 'react'

import type { NameFix } from '../../session/useNameFix'

interface Props {
  name: string
  basses: string[] // "/E" for each shape, or empty when its lowest note is the root
  at: number // the shape on screen
  fix?: NameFix // makes the name a button
}

export function ChordName({ name, basses, at, fix }: Props) {
  return (
    <p className="chord-name" style={{ '--letters': name.length } as CSSProperties}>
      {fix ? <FixName name={name} fix={fix} /> : name}
      {/* all of them in one spot, so the arrows stay under the pointer when the name changes */}
      <span className="chord-bass">
        {[...new Set(basses)].map((bass) => <span key={bass} style={{ visibility: bass === basses[at] ? undefined : 'hidden' }}>{bass}</span>)}
      </span>
    </p>
  )
}

export function FixName({ name, fix }: { name: string; fix: NameFix }) {
  return (
    <button type="button" className="fix-name" ref={fix.button} aria-expanded={fix.open} onClick={fix.toggle}>
      {name}
      <svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2l8 8 8-8" /></svg>
    </button>
  )
}
