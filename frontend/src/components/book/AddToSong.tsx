/** AddToSong.tsx — the + by a chord in the chord book. It says for a moment where the chord went */
import { useEffect, useState } from 'react'

import { addToDraft } from '../../session/songDraft'
import type { HistoryItem } from '../../types'

const SAID_FOR = 1600 // milliseconds

export function AddToSong({ chord }: { chord: HistoryItem }) {
  const [said, setSaid] = useState<{ text: string } | null>(null) // new each time, so another press starts the time over

  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(null), SAID_FOR)
    return () => clearTimeout(timer)
  }, [said])

  return (
    <div className="book-add">
      <button type="button" aria-label={`Add ${chord.name} to your song`} onClick={() => setSaid({ text: addToDraft(chord) ? 'In your song' : 'Song is full' })}>
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v10M1 6h10" /></svg>
      </button>
      <span role="status">{said?.text}</span>
    </div>
  )
}
