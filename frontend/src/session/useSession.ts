/**
 * useSession.ts — the state of one playing session: the current chord and key,
 * what is being heard right now, the chord history, the selected chord, the
 * instrument, the capo's fret, the tuning, what the fretboard and the piano each show of a
 * scale, the style Try next follows, the key if you picked it, and the speed the
 * song plays at. It starts from the song kept in this tab
 */
import { useCallback, useRef, useState } from 'react'

import type { AnalyzeResponse, HistoryItem } from '../types'
import { GUITARS, type Instrument } from './guitars'
import type { Highlight } from './intervals'
import type { PickedKey } from './keyPick'
import type { ScalePick } from './scalePick'
import { readDraft } from './songDraft'
import type { Style } from './styles'
import { TUNINGS, type TuningName } from './tunings'

export interface ScaleView {
  scalePick: ScalePick
  showBorrowed: boolean
  highlights: Highlight[]
}

// the piano starts open, with every key plain
const VIEWS: Record<'guitar' | 'piano', ScaleView> = {
  guitar: { scalePick: 'pentatonic', showBorrowed: true, highlights: ['Root'] },
  piano: { scalePick: 'none', showBorrowed: true, highlights: [] },
}

export function useSession() {
  const [draft] = useState(readDraft)
  const [committed, setCommitted] = useState<AnalyzeResponse | null>(null)
  const [heard, setHeard] = useState<AnalyzeResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(draft?.chords ?? [])
  const [selected, setSelected] = useState<number | null>(null)
  const [views, setViews] = useState(VIEWS)
  const [instrument, setInstrument] = useState<Instrument>(draft?.guitar ?? 'acoustic')
  const [capo, setCapo] = useState(draft?.capo ?? 0) // 0 is no capo
  const [tuning, setTuning] = useState<TuningName>(draft?.tuning ?? 'standard')
  const [style, setStyle] = useState<Style | null>(draft?.style ?? null) // null is any style
  const [pickedKey, setPickedKey] = useState<PickedKey | null>(draft?.picked_key ?? null) // null finds the key from the chords
  const [bpm, setBpm] = useState(draft?.bpm ?? null) // null plays at the usual speed

  // the mic callbacks read the latest history from here without being rebuilt
  const historyRef = useRef(history)
  historyRef.current = history

  // same for the style: a chord already waiting its turn follows the new pick
  const styleRef = useRef(style)
  const pickStyle = (next: Style | null) => {
    setStyle(next)
    styleRef.current = next
  }

  // and for the key
  const pickedKeyRef = useRef(pickedKey)
  const pickKey = (next: PickedKey | null) => {
    setPickedKey(next)
    pickedKeyRef.current = next
  }

  // a strum that resolved to a chord
  const commit = useCallback((res: AnalyzeResponse) => {
    setCommitted(res)
    setHistory(res.history)
    historyRef.current = res.history // a queued strum must build on this one
  }, [])

  const changeView = (name: keyof typeof VIEWS, change: Partial<ScaleView>) =>
    setViews((now) => ({ ...now, [name]: { ...now[name], ...change } }))

  // the piano has no capo, but keeps its fret for the next guitar
  const pickInstrument = (name: Instrument) => {
    setInstrument(name)
    if (name !== 'piano') setCapo((fret) => Math.min(fret, GUITARS[name].maxCapo))
  }

  // the instrument, the capo, the tuning and the style stay: clearing the song doesn't put them down
  const reset = () => {
    setHistory([])
    setCommitted(null)
    setHeard(null)
    setSelected(null)
    setViews(VIEWS)
    pickKey(null)
    setBpm(null)
  }

  return {
    draft, committed, heard, history, historyRef, selected, views, instrument, capo, tuning: TUNINGS[tuning], style, styleRef, pickedKey, pickedKeyRef, bpm,
    setHeard, setSelected, changeView, pickInstrument, setCapo, setTuning, pickStyle, pickKey, setBpm, commit, reset,
  }
}
