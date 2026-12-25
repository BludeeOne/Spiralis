/** FretboardBar.tsx — the controls for what the fretboard or the piano shows and plays, and what its colors mean */
import type { ReactNode } from 'react'

import type { Highlight, Interval } from '../../session/intervals'
import { shownPick, type ScalePick } from '../../session/scalePick'
import { usePhone } from '../../session/usePhone'
import { HighlightPicker } from './HighlightPicker'
import { KeySelects, type KeyChoice } from './KeySelects'

interface Props {
  title: string
  keyChoice: KeyChoice
  scales: [ScalePick, string][]
  keyMode: string
  pick: ScalePick
  onPick: (pick: ScalePick) => void
  hear?: {
    playing: boolean
    canPlay: boolean // false when the scale could not be loaded
    onHear: () => void
  }
  highlights: Highlight[]
  available: Interval[]
  onHighlights: (highlights: Highlight[]) => void
  capo?: { // left out for the piano
    fret: number // 0 is no capo
    max: number
    onCapo: (fret: number) => void
  }
  hasBorrowed: boolean // the scale has notes that the key doesn't
  showBorrowed: boolean
  onShowBorrowed: (show: boolean) => void
  children?: ReactNode // more controls, after its own
}

export function FretboardBar({
  title, keyChoice, scales, keyMode, pick, onPick, hear, highlights, available, onHighlights, capo, hasBorrowed, showBorrowed, onShowBorrowed, children,
}: Props) {
  const phone = usePhone()
  const legend = pick !== 'none' && (
    <ul className="fretboard-legend">
      {highlights.includes('Root') && <li><i style={{ background: 'var(--gold)' }} /> Root</li>}
      <li><i style={{ background: 'var(--text)' }} /> In the key</li>
      {hasBorrowed && (
        <li>
          <label className="ink-check">
            <input type="checkbox" checked={showBorrowed} onChange={(e) => onShowBorrowed(e.target.checked)} />
            <i style={{ background: 'var(--coral)' }} /> Borrowed notes
          </label>
        </li>
      )}
    </ul>
  )

  return (
    <div className="caption-box fretboard-bar">
      <h2>{title}</h2>
      <KeySelects {...keyChoice} />

      <label>
        Scale
        <select className="ink-select scale-select" value={shownPick(pick, keyMode)} onChange={(e) => onPick(e.target.value as ScalePick)}>
          {scales.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>

      {hear && (
        <button type="button" className="hear-button" onClick={hear.onHear} disabled={!hear.canPlay}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d={hear.playing ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} />
          </svg>
          {hear.playing ? 'Stop' : 'Hear it'}
        </button>
      )}

      <HighlightPicker highlights={highlights} available={available} onHighlights={onHighlights}>
        {phone && legend}
      </HighlightPicker>

      {capo && (
        <label>
          Capo
          <select className="ink-select" value={capo.fret} onChange={(e) => capo.onCapo(Number(e.target.value))}>
            <option value={0}>{phone ? 'Capo' : 'None'}</option>
            {Array.from({ length: capo.max }, (_, i) => <option key={i + 1} value={i + 1}>{phone ? 'Capo' : 'Fret'} {i + 1}</option>)}
          </select>
        </label>
      )}

      {!phone && legend}
      {children}
    </div>
  )
}
