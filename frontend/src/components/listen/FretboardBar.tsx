/** FretboardBar.tsx — the controls for what the fretboard shows and plays, and what its colors mean */
import type { Interval } from '../../session/intervals'
import { scaleOptions, shownPick, type ScalePick } from '../../session/scalePick'
import { HighlightPicker } from './HighlightPicker'

interface Props {
  keyMode: string
  pick: ScalePick
  onPick: (pick: ScalePick) => void
  playing: boolean
  canPlay: boolean // false when the scale could not be loaded
  onHear: () => void
  highlights: Interval[]
  available: Interval[]
  onHighlights: (highlights: Interval[]) => void
  maxCapo: number
  capo: number // 0 is no capo
  onCapo: (capo: number) => void
  hasBorrowed: boolean // the scale has notes that the key doesn't
  showBorrowed: boolean
  onShowBorrowed: (show: boolean) => void
}

export function FretboardBar({
  keyMode, pick, onPick, playing, canPlay, onHear, highlights, available, onHighlights,
  maxCapo, capo, onCapo, hasBorrowed, showBorrowed, onShowBorrowed,
}: Props) {
  return (
    <div className="caption-box fretboard-bar">
      <h2>Fretboard</h2>

      <label>
        Scale
        <select className="ink-select scale-select" value={shownPick(pick, keyMode)} onChange={(e) => onPick(e.target.value as ScalePick)}>
          {scaleOptions(keyMode).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>

      <button type="button" className="hear-button" onClick={onHear} disabled={!canPlay}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d={playing ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} />
        </svg>
        {playing ? 'Stop' : 'Hear it'}
      </button>

      <HighlightPicker highlights={highlights} available={available} onHighlights={onHighlights} />

      <label>
        Capo
        <select className="ink-select" value={capo} onChange={(e) => onCapo(Number(e.target.value))}>
          <option value={0}>None</option>
          {Array.from({ length: maxCapo }, (_, i) => <option key={i + 1} value={i + 1}>Fret {i + 1}</option>)}
        </select>
      </label>

      <ul className="fretboard-legend">
        <li><i style={{ background: 'var(--gold)' }} /> Root</li>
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
    </div>
  )
}
