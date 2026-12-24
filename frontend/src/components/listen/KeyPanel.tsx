/** KeyPanel.tsx — detected key and its relative major/minor */

import type { KeyInfo } from '../../types'
import { Pending } from '../shared/Pending'

export function KeyPanel({ keyInfo, pending }: { keyInfo: KeyInfo | null; pending: boolean }) {
  return (
    <section className="now-key" aria-label="Key">
      <h2>Key</h2>
      {keyInfo ? (
        <>
          <p className="key-name">{keyInfo.name}</p>
          {keyInfo.relative && <p className="now-aside">Relative {keyInfo.relative}</p>}
        </>
      ) : pending ? <Pending fn="estimate_key" /> : <p className="empty">Play a few chords to find the key</p>}
    </section>
  )
}
