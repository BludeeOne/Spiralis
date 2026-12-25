/** KeySelects.tsx — the key's note and major or minor, as the first dropdowns by the fretboard or the piano */
import { KEY_NAMES, type PickedKey } from '../../session/keyPick'
import { usePhone } from '../../session/usePhone'
import type { KeyInfo } from '../../types'

export interface KeyChoice {
  found: KeyInfo | null // the key in use, picked or found from the chords
  picked: PickedKey | null // null finds the key from the chords
  onPick: (key: PickedKey | null) => void
}

export function KeySelects({ found, picked, onPick }: KeyChoice) {
  const phone = usePhone() // no room for a label above it, so each choice says it
  const tonic = picked?.tonic ?? found?.tonic
  const mode = (picked ?? found)?.mode === 'minor' ? 'minor' : 'major'
  const names = KEY_NAMES[mode]

  return (
    <div className="key-selects">
      <label>
        Key
        <select className="ink-select" value={picked?.tonic ?? 'auto'} onChange={(e) => onPick(e.target.value === 'auto' ? null : { tonic: Number(e.target.value), mode })}>
          <option value="auto">{picked ? 'Auto' : tonic === undefined ? 'Pick a key' : `Auto: ${names[tonic]}`}</option>
          {names.map((name, i) => <option key={i} value={i}>{phone ? `Key: ${name}` : name}</option>)}
        </select>
      </label>
      {tonic !== undefined && (
        <select className="ink-select" aria-label="Major or minor" value={mode} onChange={(e) => onPick({ tonic, mode: e.target.value as PickedKey['mode'] })}>
          <option value="major">Major</option>
          <option value="minor">Minor</option>
        </select>
      )}
    </div>
  )
}
