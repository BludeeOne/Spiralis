/**
 * useSession.ts — the state of one playing session: the current chord and key,
 * what is being heard right now, the chord history, the selected chord and the
 * scale picked for the fretboard, with or without its borrowed notes, and the
 * intervals highlighted on it, and the capo's fret
 */
import { useCallback, useRef, useState } from 'react'

import type { AnalyzeResponse, HistoryItem } from '../types'
import type { Interval } from './intervals'
import type { ScalePick } from './scalePick'

export function useSession() {
  const [committed, setCommitted] = useState<AnalyzeResponse | null>(null)
  const [heard, setHeard] = useState<AnalyzeResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [scalePick, setScalePick] = useState<ScalePick>('pentatonic')
  const [showBorrowed, setShowBorrowed] = useState(true)
  const [highlights, setHighlights] = useState<Interval[]>([])
  const [capo, setCapo] = useState(0) // 0 is no capo

  // the mic callbacks read the latest history from here without being rebuilt
  const historyRef = useRef(history)
  historyRef.current = history

  // a strum that resolved to a chord
  const commit = useCallback((res: AnalyzeResponse) => {
    setCommitted(res)
    setHistory(res.history)
    historyRef.current = res.history // a queued strum must build on this one
  }, [])

  // the capo stays: clearing the session doesn't take it off the guitar
  const reset = () => {
    setHistory([])
    setCommitted(null)
    setHeard(null)
    setSelected(null)
    setScalePick('pentatonic')
    setShowBorrowed(true)
    setHighlights([])
  }

  return {
    committed, heard, history, historyRef, selected, scalePick, showBorrowed, highlights, capo,
    setHeard, setSelected, setScalePick, setShowBorrowed, setHighlights, setCapo, commit, reset,
  }
}
