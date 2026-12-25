/** KeyPanel.tsx — the key and its relative major/minor. Click its name to pick another from a menu of them all */

import { useRef, useState } from 'react'

import { KEY_NAMES, type PickedKey } from '../../session/keyPick'
import { useDismiss } from '../../session/useDismiss'
import type { KeyChoice } from './KeySelects'

const MODES = [['major', 'Major', ''], ['minor', 'Minor', 'm']] as const

export function KeyPanel({ found, picked, onPick }: KeyChoice) {
  const [open, setOpen] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  const close = () => {
    if (picker.current?.contains(document.activeElement)) button.current?.focus()
    setOpen(false)
  }
  useDismiss(open, close, picker)

  const pick = (key: PickedKey | null) => {
    onPick(key)
    close()
  }

  return (
    <section className="now-key" aria-label="Key">
      <h2>Key</h2>
      <div className="key-picker" ref={picker}>
        <button type="button" className={found ? 'key-name' : 'key-name none'} ref={button} aria-expanded={open} aria-controls="key-menu" onClick={() => setOpen(!open)}>
          {found?.name ?? 'Pick a key'}
          <svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2l8 8 8-8" /></svg>
        </button>
        {open && (
          <div className="key-menu" id="key-menu" role="group" aria-label="Keys">
            <button type="button" className="key-auto" aria-pressed={!picked} onClick={() => pick(null)}>
              Auto <small>Spiralis finds the key</small>
            </button>
            {MODES.map(([mode, label, suffix]) => (
              <div key={mode} role="group" aria-label={label}>
                <p>{label}</p>
                {KEY_NAMES[mode].map((name, tonic) => (
                  <button key={name} type="button" aria-label={`${name} ${mode}`} aria-pressed={picked?.tonic === tonic && picked.mode === mode} onClick={() => pick({ tonic, mode })}>
                    {name + suffix}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      {found ? found.relative && <p className="now-aside">Relative {found.relative}</p> : <p className="empty">or play a few chords</p>}
    </section>
  )
}
