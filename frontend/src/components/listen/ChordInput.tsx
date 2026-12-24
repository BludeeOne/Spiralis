/** ChordInput.tsx — type chords instead of playing them */
import { useRef, useState, type FormEvent } from 'react'

import type { Simplified } from '../../types'

interface Props {
  onAdd: (text: string) => Promise<Simplified[]> // throws when a chord can't be read
  autoFocus: boolean
}

export function ChordInput({ onAdd, autoFocus }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [simplified, setSimplified] = useState<Simplified[]>([])
  const busy = useRef(false) // a second Enter must not add the chords twice

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy.current || !text.trim()) return
    busy.current = true

    try {
      setSimplified(await onAdd(text))
      setError(null)
      setText((now) => (now === text ? '' : now)) // keep what was typed in the meantime
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err)) // the text stays, ready to fix
    } finally {
      busy.current = false
    }
  }

  const edit = (value: string) => {
    setText(value)
    setError(null)
    setSimplified([])
  }

  return (
    <form className="chord-input" onSubmit={submit}>
      <input
        value={text}
        onChange={(e) => edit(e.target.value)}
        placeholder="Type your chords here"
        autoFocus={autoFocus}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Type your chords"
        aria-invalid={error !== null}
        aria-describedby="chord-input-note"
      />
      {text.trim() && <button className="ghost">Add</button>}
      <p id="chord-input-note" className={error ? 'bad' : undefined} aria-live="polite">
        {error ?? simplified.map(({ typed, name }) => `${typed} is read as ${name} for now.`).join(' ')}
      </p>
    </form>
  )
}
