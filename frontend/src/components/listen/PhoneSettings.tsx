/** PhoneSettings.tsx — on a phone, the choices you make once: they wait in a sheet instead of taking room on the page */
import { useRef } from 'react'

import { AccountLink } from '../shared/AccountLink'

interface Props {
  simpleTheory: boolean
  onSimpleTheory: (simple: boolean) => void
  simpleGuitar: boolean
  onSimpleGuitar: (simple: boolean) => void
  leftHanded: boolean
  onLeftHanded: (leftHanded: boolean) => void
}

export function PhoneSettings({ simpleTheory, onSimpleTheory, simpleGuitar, onSimpleGuitar, leftHanded, onLeftHanded }: Props) {
  const sheet = useRef<HTMLDialogElement>(null)
  const close = () => sheet.current?.close()

  const choices = [
    { label: 'Simplify theory', on: simpleTheory, onChange: onSimpleTheory },
    { label: 'Simplify guitar', on: simpleGuitar, onChange: onSimpleGuitar },
    { label: 'Left-handed', on: leftHanded, onChange: onLeftHanded },
  ]

  return (
    <div className="phone-settings">
      <button type="button" className="settings-button" aria-label="Settings" onClick={() => sheet.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7h9M18 7h3M3 17h3M12 17h9" /><circle cx="15" cy="7" r="3" /><circle cx="9" cy="17" r="3" />
        </svg>
      </button>

      {/* a tap that lands on the dialog itself, not on what's in it, is a tap beside the sheet */}
      <dialog ref={sheet} className="settings-sheet" aria-labelledby="settings-title" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        <div>
          <header>
            <h2 id="settings-title">Settings</h2>
            <button type="button" onClick={close}>Done</button>
          </header>
          {choices.map(({ label, on, onChange }) => (
            <label key={label}>
              {label}
              <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
            </label>
          ))}
          <AccountLink sentence />
        </div>
      </dialog>
    </div>
  )
}
