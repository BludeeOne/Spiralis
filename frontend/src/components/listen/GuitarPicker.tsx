/** GuitarPicker.tsx — which guitar the page shows */
import { GUITARS, type GuitarName } from '../../session/guitars'

interface Props {
  guitar: GuitarName
  onGuitar: (guitar: GuitarName) => void
}

export function GuitarPicker({ guitar, onGuitar }: Props) {
  return (
    <div className="caption-box guitar-box" role="group" aria-labelledby="guitar-title">
      <h3 id="guitar-title">Guitar</h3>
      {Object.entries(GUITARS).map(([name, { label }]) => (
        <button key={name} type="button" className="ink-button" aria-pressed={guitar === name} onClick={() => onGuitar(name as GuitarName)}>
          {label}
        </button>
      ))}
    </div>
  )
}
