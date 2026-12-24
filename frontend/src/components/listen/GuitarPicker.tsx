/** GuitarPicker.tsx — which guitar the page shows, and the hand it is made for */
import { GUITARS, type GuitarName } from '../../session/guitars'

interface Props {
  guitar: GuitarName
  onGuitar: (guitar: GuitarName) => void
  leftHanded: boolean
  onLeftHanded: (leftHanded: boolean) => void
}

export function GuitarPicker({ guitar, onGuitar, leftHanded, onLeftHanded }: Props) {
  return (
    <div className="caption-box" role="group" aria-labelledby="guitar-title">
      <h3 id="guitar-title">Guitar</h3>
      {Object.entries(GUITARS).map(([name, { label }]) => (
        <button key={name} type="button" className="ink-button" aria-pressed={guitar === name} onClick={() => onGuitar(name as GuitarName)}>
          {label}
        </button>
      ))}
      <label className="ink-check">
        <input type="checkbox" checked={leftHanded} onChange={(e) => onLeftHanded(e.target.checked)} />
        Left-handed
      </label>
    </div>
  )
}
