/** Settings.tsx — the choices you make once: they wait in a sheet instead of taking room on the page */
import { useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useAccount } from '../../session/account'
import type { Settings as Choices } from '../../types'
import { AccountLink } from './AccountLink'
import { ChangePassword } from './ChangePassword'

const LABELS: [keyof Choices, string][] = [
  ['simple_guitar', 'Simplify instrument'],
  ['left_handed', 'Left-handed'],
]

const CHORD_VIEWS = [[false, 'Stars'], [true, 'Shapes']] as const

interface Props {
  settings: Choices
  onChange: (name: keyof Choices, on: boolean) => void
  onError: (err: unknown) => void
  onTour?: () => void // on the page that has one
  children?: ReactNode // what else a page keeps in here
}

export function Settings({ settings, onChange, onError, onTour, children }: Props) {
  const { user, logout } = useAccount()
  const sheet = useRef<HTMLDialogElement>(null)
  const [timesClosed, setTimesClosed] = useState(0)
  const { pathname } = useLocation()
  const close = () => sheet.current?.close()

  return (
    <div className="settings">
      <button type="button" className="settings-button" aria-label="Settings" onClick={() => sheet.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7h9M18 7h3M3 17h3M12 17h9" /><circle cx="15" cy="7" r="3" /><circle cx="9" cy="17" r="3" />
        </svg>
      </button>

      {/* a tap that lands on the dialog itself, not on what's in it, is a tap beside the sheet */}
      <dialog ref={sheet} className="settings-sheet" aria-labelledby="settings-title"
        onClose={() => setTimesClosed((n) => n + 1)} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        <div>
          <header>
            <h2 id="settings-title">Settings</h2>
            <button type="button" onClick={close}>Done</button>
          </header>
          {children}
          <div className="settings-view" role="radiogroup" aria-labelledby="chord-view">
            <span id="chord-view">Chord view</span>
            {CHORD_VIEWS.map(([shapes, label]) => (
              <label key={label}>
                <input type="radio" name="chord-view" checked={settings.chord_shapes === shapes} onChange={() => onChange('chord_shapes', shapes)} />
                {label}
              </label>
            ))}
          </div>
          {LABELS.map(([name, label]) => (
            <label key={name}>
              {label}
              <input type="checkbox" role="switch" checked={settings[name]} onChange={(e) => onChange(name, e.target.checked)} />
            </label>
          ))}
          {onTour && <button type="button" className="settings-account" onClick={() => { close(); onTour() }}>Show me around</button>}
          {/* on a computer your name in the header leads there */}
          {user && pathname !== '/songs' && <Link to="/songs" className="settings-account settings-songs">Your songs</Link>}
          {/* the key empties the form when the sheet closes */}
          {user && <ChangePassword key={timesClosed} username={user.username} />}
          {user
            ? <button type="button" className="settings-account" onClick={() => { logout().catch(onError) }}>Sign out <span>{user.username}</span></button>
            : <AccountLink className="settings-account" />}
        </div>
      </dialog>
    </div>
  )
}
