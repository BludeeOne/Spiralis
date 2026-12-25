/** ChangePassword.tsx — a row in the settings that opens into a small form */
import { useState, type FormEvent } from 'react'

import { changePassword } from '../../api'

export function ChangePassword({ username }: { username: string }) {
  const [step, setStep] = useState<'closed' | 'open' | 'saving' | 'changed'>('closed')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setStep('saving')

    try {
      await changePassword(current, next)
      setStep('changed')
    } catch (err) {
      setError((err as Error).message)
      setStep('open')
    }
  }

  if (step === 'changed') return <p className="settings-password" role="status">Password changed. Your other devices are signed out.</p>
  if (step === 'closed') return <button type="button" className="settings-account" onClick={() => setStep('open')}>Change password</button>

  return (
    <form className="settings-password" onSubmit={handleSubmit}>
      {/* tells a password manager whose password this is */}
      <input hidden readOnly value={username} autoComplete="username" />
      <label>
        Current password
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" autoFocus required />
      </label>
      <label>
        New password, at least 8 characters
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} autoComplete="new-password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={step === 'saving'}>Change password</button>
    </form>
  )
}
