/** StylePanel.tsx — the styles Try next can follow, and the progressions of the picked one in the song's key. Click one to hear it */

import { useEffect, useState, type RefObject } from 'react'

import type { ScaleExample } from '../../audio/useScaleExample'
import { STYLES, type Style } from '../../session/styles'
import { useLoops, type LoopChord } from '../../session/useLoops'
import type { KeyInfo } from '../../types'
import { chordMood } from './dialLayout'

interface Props {
  panel: RefObject<HTMLDivElement>
  style: Style | null // null is any style
  onStyle: (style: Style | null) => void
  keyInfo: KeyInfo | null
  piano: boolean // keys instead of a guitar's neck
  capo: number
  frets: number // how many the guitar has
  example: ScaleExample
}

/** Which chord of the loop is sounding, by how many notes have been played. -1 when something else plays. */
function soundingChord(loop: LoopChord[], { played, ringing, hushed }: ScaleExample): number {
  const now = played.at(-1)
  if (!now || !ringing || hushed) return -1
  let start = 0
  return loop.findIndex(({ notes }) => {
    start += notes.length
    return played.length <= start && notes.includes(now)
  })
}

export function StylePanel({ panel, style, onStyle, keyInfo, piano, capo, frets, example }: Props) {
  const loops = useLoops(style, keyInfo, piano, capo, frets)
  const [picked, setPicked] = useState<LoopChord[] | null>(null) // the last one asked to play

  // it opens low on the page, and grows once the progressions are here
  useEffect(() => { panel.current?.scrollIntoView({ block: 'nearest' }) }, [panel, loops])

  return (
    <div className="style-panel" id="style-panel" ref={panel} role="group" aria-label="Styles">
      <div className="style-names">
        {[[null, 'Any'] as const, ...STYLES].map(([name, label]) => (
          <button key={label} type="button" aria-pressed={name === style} onClick={() => onStyle(name)}>{label}</button>
        ))}
      </div>
      {!style ? <p>Try next follows the key.</p>
        : !keyInfo ? <p>Play or type a chord to see this style’s progressions in your key.</p>
        : loops?.map((loop, l) => {
          const sounding = loop === picked ? soundingChord(loop, example) : -1
          const going = sounding >= 0 && sounding < loop.length - 1
          return (
            <button key={l} type="button" className="style-loop" onClick={() => {
              if (going) return example.stop()
              setPicked(loop)
              example.strumAll(loop.map((chord) => chord.notes))
            }}>
              {loop.map((chord, i) => (
                <span key={i} className={`loop-chord mood-${chordMood(chord, keyInfo) ?? 'borrowed'}${i === sounding ? ' sounding' : ''}`}>
                  {chord.name} <small>{chord.simple}</small>
                </span>
              ))}
              <span className="loop-hear">
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d={going ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} /></svg>
                {going ? 'Stop' : 'Hear it'}
              </span>
            </button>
          )
        })}
    </div>
  )
}
