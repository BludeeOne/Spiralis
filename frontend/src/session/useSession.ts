/**
 * useSession.ts — the state of one playing session: the current chord and key,
 * what is being heard right now, the chord history and the selected chord
 */
import { useCallback, useRef, useState } from 'react'

import type { AnalyzeResponse, HistoryItem } from '../types'

export function useSession() {
  const [committed, setCommitted] = useState<AnalyzeResponse | null>(null)
  const [heard, setHeard] = useState<AnalyzeResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selected, setSelected] = useState<number | null>(null)

  // the mic callbacks read the latest history from here without being rebuilt
  const historyRef = useRef(history)
  historyRef.current = history

  // a strum that resolved to a chord
  const commit = useCallback((res: AnalyzeResponse) => {
    setCommitted(res)
    setHistory(res.history)
    historyRef.current = res.history // a queued strum must build on this one
  }, [])

  const reset = () => { setHistory([]); setCommitted(null); setHeard(null); setSelected(null) }

  return { committed, heard, history, historyRef, selected, setHeard, setSelected, commit, reset }
}
