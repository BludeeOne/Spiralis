/**
 * useSession.ts — the state of one playing session: the current chord and key,
 * what is being heard right now, the chord history, the selected chord and the
 * scale picked for the fretboard, with or without its borrowed notes, and the
 * intervals highlighted on it, the guitar and
 * its capo's fret, and which hand it is made for, and the style Try next follows
 */
import { useCallback, useRef, useState } from 'react'

import type { AnalyzeResponse, HistoryItem } from '../types'
import { GUITARS, type GuitarName } from './guitars'
import type { Interval } from './intervals'
import type { ScalePick } from './scalePick'
import type { Style } from './styles'

export function useSession() {
  const [committed, setCommitted] = useState<AnalyzeResponse | null>(null)
  const [heard, setHeard] = useState<AnalyzeResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [scalePick, setScalePick] = useState<ScalePick>('pentatonic')
  const [showBorrowed, setShowBorrowed] = useState(true)
  const [highlights, setHighlights] = useState<Interval[]>([])
  const [guitar, setGuitar] = useState<GuitarName>('acoustic')
  const [capo, setCapo] = useState(0) // 0 is no capo
  const [leftHanded, setLeftHanded] = useState(false)
  const [style, setStyle] = useState<Style | null>(null) // null is any style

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
    committed, heard, history, historyRef, selected, scalePick, showBorrowed, highlights, guitar, capo, leftHanded, style, styleRef,
    setHeard, setSelected, setScalePick, setShowBorrowed, setHighlights, pickGuitar, setCapo, setLeftHanded, pickStyle, commit, reset,
  }
}
