/** usePicked.ts — the single note being picked right now and where to show it, or null. Give it no analyser when nobody is looking. */
import { useEffect, useState, type MutableRefObject } from 'react'

import { handOnNeck, pickTracker } from '../session/picked'
import { OPEN_STRINGS, type WalkNote } from '../session/scaleWalk'
import { freqToNote, yin } from './pitch'

const LOWEST = Math.min(...OPEN_STRINGS) // some chords read as one note far below the guitar

export function usePicked(analyser: AnalyserNode | null, gate: MutableRefObject<number>, capo: number, frets: number) {
  const [picked, setPicked] = useState<WalkNote | null>(null)

  useEffect(() => {
    if (!analyser) return
    const track = pickTracker()
    const place = handOnNeck(OPEN_STRINGS, capo, frets)
    // half of what the tuner listens to, so a fast run doesn't blur together
    const buf = new Float32Array(analyser.fftSize / 2)
    let shown: number | null = null

    const id = setInterval(() => {
      analyser.getFloatTimeDomainData(buf)
      const hz = yin(buf, analyser.context.sampleRate, gate.current)
      const heard = hz ? freqToNote(hz).midi : null
      const midi = track(heard !== null && heard >= LOWEST ? heard : null, performance.now())
      if (midi === shown) return
      shown = midi
      setPicked(midi === null ? null : place(midi))
    }, 30)

    return () => {
      clearInterval(id)
      setPicked(null)
    }
  }, [analyser, gate, capo, frets])

  return picked
}
