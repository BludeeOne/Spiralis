/** GuitarPicker.tsx — which instrument the page shows. The piano is left out on a phone */
import { GUITARS, type GuitarName, type Instrument } from '../../session/guitars'
import { usePhone } from '../../session/usePhone'

interface Props {
  instrument: Instrument
  onInstrument: (instrument: Instrument) => void
}

export function GuitarPicker({ instrument, onInstrument }: Props) {
  const phone = usePhone()
  const guitars = Object.entries(GUITARS).map(([name, { label }]): [Instrument, string] => [name as GuitarName, label])
  const choices: [Instrument, string][] = phone ? guitars : [...guitars, ['piano', 'Piano']]

  return (
    <div className="caption-box guitar-box" role="group" aria-labelledby="guitar-title">
      <h3 id="guitar-title">{phone ? 'Guitar' : 'Instrument'}</h3>
      {choices.map(([name, label]) => (
        <button key={name} type="button" className="ink-button" aria-pressed={instrument === name} onClick={() => onInstrument(name)}>
          {label}
        </button>
      ))}
    </div>
  )
}
