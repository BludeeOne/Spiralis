/**
 * useSession.ts — the state of one playing session: the current chord and key,
 * what is being heard right now, the chord history, the selected chord and the
 * scale picked for the fretboard, with or without its borrowed notes, and the
 * intervals highlighted on it, the guitar and
 * its capo's fret, and the style Try next follows. It starts from the song kept in this tab
 */
import { useCallback, useRef, useState } from 'react'

import type { AnalyzeResponse, HistoryItem } from '../types'
import { GUITARS, type GuitarName } from './guitars'
import type { Interval } from './intervals'
import type { ScalePick } from './scalePick'
import { readDraft } from './songDraft'
import type { Style } from './styles'

export function useSession() {
  const [draft] = useState(readDraft)
  const [committed, setCommitted] = useState<AnalyzeResponse | null>(null)
  const [heard, setHeard] = useState<AnalyzeResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(draft?.chords ?? [])
  const [selected, setSelected] = useState<number | null>(null)
  const [scalePick, setScalePick] = useState<ScalePick>('pentatonic')
  const [showBorrowed, setShowBorrowed] = useState(true)
  const [highlights, setHighlights] = useState<Interval[]>([])
  const [guitar, setGuitar] = useState<GuitarName>(draft?.guitar ?? 'acoustic')
  const [capo, setCapo] = useState(draft?.capo ?? 0) // 0 is no capo
  const [style, setStyle] = useState<Style | null>(draft?.style ?? null) // null is any style

  // the mic callbacks read the latest history from here without being rebuilt
  const historyRef = useRef(history)
  historyRef.current = history

  // same for the style: a chord already waiting its turn follows the new pick
  const styleRef = useRef(style)
  const pickStyle = (next: Style | null) => {
    setStyle(next)
    styleRef.current = next
  }

  // a strum that resolved to a chord
  const commit = useCallback((res: AnalyzeResponse) => {
    setCommitted(res)
    setHistory(res.history)
    historyRef.current = res.history // a queued strum must build on this one
  }, [])

  const pickGuitar = (name: GuitarName) => {
    setGuitar(name)
    setCapo((fret) => Math.min(fret, GUITARS[name].maxCapo))
  }

  // the guitar, its capo and the style stay: clearing the song doesn't put them down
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
    draft, committed, heard, history, historyRef, selected, scalePick, showBorrowed, highlights, guitar, capo, style, styleRef,
    setHeard, setSelected, setScalePick, setShowBorrowed, setHighlights, pickGuitar, setCapo, pickStyle, commit, reset,
  }
}
