/** ScalesPicker.tsx — the scales made for the key, one click away from the fretboard */
import { fittingScales, shownPick, type ScalePick } from '../../session/scalePick'

interface Props {
  keyMode: string
  pick: ScalePick
  onPick: (pick: ScalePick) => void
}

export function ScalesPicker({ keyMode, pick, onPick }: Props) {
  return (
    <div className="caption-box" role="group" aria-labelledby="scales-title">
      <h3 id="scales-title">Scales that fit</h3>
      {fittingScales(keyMode).map(([value, label]) => (
        <button key={value} type="button" className="ink-button" aria-pressed={shownPick(pick, keyMode) === value} onClick={() => onPick(value)}>
          {label}
        </button>
      ))}
    </div>
  )
}
