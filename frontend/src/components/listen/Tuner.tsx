/** Tuner.tsx — the note heard in the middle of a ruler, and a star for how sharp or flat it is (see audio/pitch.ts) */

import { useEffect, useRef, useState } from 'react'
import { freqToNote, SHARPS, yin, type NoteReading } from '../../audio/pitch'
import { star } from './star'

const STANDARD = [
  { label: 'E2', midi: 40 }, { label: 'A2', midi: 45 }, { label: 'D3', midi: 50 },
  { label: 'G3', midi: 55 }, { label: 'B3', midi: 59 }, { label: 'E4', midi: 64 },
]

// the ruler: a long tick at each note, 20 cents between the short ones
const TICKS = Array.from({ length: 21 }, (_, i) => `M${i * 20} ${i % 5 ? 17 : 13}V${i % 5 ? 27 : 31}`).join('')
const STAR = star(.2)
const STAR_CORNERS = star(.3, Math.PI / 4)

const LIVE_MS = 500 // after this long with no pitch, the reading is "held" (still shown, dimmed)

export function Tuner({ analyser }: { analyser: AnalyserNode | null }) {
  const [reading, setReading] = useState<NoteReading | null>(null)
  const [held, setHeld] = useState(false)
  const lastSeen = useRef(0)

  useEffect(() => {
    if (!analyser) { setHeld(true); return } // stopped: keep the last note on screen
    const buf = new Float32Array(analyser.fftSize)
    const sr = analyser.context.sampleRate
    const id = setInterval(() => {
      analyser.getFloatTimeDomainData(buf)
      const hz = yin(buf, sr)
      const now = performance.now()
      if (hz && hz > 60 && hz < 1200) { lastSeen.current = now; setReading(freqToNote(hz)); setHeld(false) }
      else if (now - lastSeen.current > LIVE_MS) setHeld(true) // never clears, just holds the last note
    }, 60)
    return () => clearInterval(id)
  }, [analyser])

  const strip = reading ? [-2, -1, 0, 1, 2].map((d) => SHARPS[(((reading.midi + d) % 12) + 12) % 12]) : ['–', '–', '–', '–', '–']
  const inTune = reading && Math.abs(reading.cents) <= 5
  const nearest = reading ? STANDARD.reduce((a, b) => (Math.abs(b.midi - reading.midi) < Math.abs(a.midi - reading.midi) ? b : a)) : null
  // notes are a quarter of the ruler apart
  const starAt = 50 + (reading ? reading.cents / 100 : 0) * 25

  return (
    <section className="now-tuner" aria-label="Tuner">
      <h2>Tuner</h2>
      <p className="now-aside">
        {reading
          ? <>{held && 'Last heard · '}{reading.hz.toFixed(1)} Hz · {reading.cents > 0 ? '+' : ''}{reading.cents}¢ · nearest string {nearest?.label}</>
          : 'Pluck one string'}
      </p>
      <div className={`tuner-ruler ${inTune ? 'in-tune' : ''} ${held || !reading ? 'held' : ''}`} role="meter"
        aria-valuemin={-50} aria-valuemax={50} aria-valuenow={reading?.cents ?? 0}
        aria-label={reading ? `${reading.name}${reading.octave}, ${reading.cents} cents` : 'No note'}>
        {strip.map((n, i) => <span key={i} style={{ left: `${i * 25}%` }}>{n}</span>)}
        <svg className="tuner-ticks" viewBox="0 0 400 44" preserveAspectRatio="none"><path d={`M0 22H400${TICKS}`} /></svg>
        {reading && <svg className="tuner-star" viewBox="-24 -24 48 48" style={{ left: `${starAt}%` }}><path d={STAR} transform="scale(24)" /><path d={STAR_CORNERS} transform="scale(13)" /></svg>}
      </div>
    </section>
  )
}
