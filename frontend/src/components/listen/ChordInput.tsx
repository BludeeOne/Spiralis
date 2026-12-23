/** ChordInput.tsx — type chords instead of playing them */
import { useRef, useState, type FormEvent } from 'react'

import type { Simplified } from '../../types'

const EXAMPLE = 'C G Am F'

interface Props {
  empty: boolean // no chords yet, so offer a first progression
  onAdd: (text: string) => Promise<Simplified[]> // throws when a chord can't be read
}

export function ChordInput({ empty, onAdd }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [simplified, setSimplified] = useState<Simplified[]>([])
  const busy = useRef(false) // a second Enter must not add the chords twice

  const add = async (chords: string) => {
    if (busy.current || !chords.trim()) return
    busy.current = true

    try {
      setSimplified(await onAdd(chords))
      setError(null)
      setText((now) => (now === chords ? '' : now)) // keep what was typed in the meantime
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err)) // the text stays, ready to fix
    } finally {
      busy.current = false
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    add(text)
  }

  const edit = (value: string) => {
    setText(value)
    setError(null)
    setSimplified([])
  }

  const note = () => {
    if (error) return error
    if (empty) {
      return <>No guitar, or new to chords? <button type="button" onClick={() => add(EXAMPLE)}>Start with {EXAMPLE}</button></>
    }
    return simplified.map(({ typed, name }) => `${typed} is read as ${name} for now.`).join(' ')
  }

  return (
    <form className="chord-input" onSubmit={submit}>
      <label htmlFor="typed-chords">Type chords</label>
      <input
        id="typed-chords"
        value={text}
        onChange={(e) => edit(e.target.value)}
        placeholder={EXAMPLE}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby="typed-chords-note"
      />
      <button className="ghost" disabled={!text.trim()}>Add</button>
      <p id="typed-chords-note" className={error ? 'chord-input-note bad' : 'chord-input-note'} aria-live="polite">
        {note()}
      </p>
    </form>
  )
}
