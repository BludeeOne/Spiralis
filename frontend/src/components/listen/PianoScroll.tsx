/** PianoScroll.tsx — slides the keys sideways, with the whole piano in small below them. Its gold frame is the part on screen.
    Notes that are played come into view by themselves */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

import type { WalkNote } from '../../session/scaleWalk'
import { blacks, BLACK_H, BLACK_W, clampStart, KEY_H, KEY_W, LAST_START, octaveFrom, SHOWN, shownRange, START, startFor, whites } from './keyboard'

const COUNT = whites.length
const share = (keys: number) => `${(keys / COUNT) * 100}%`

const SmallPiano = ({ hands }: { hands: Map<number, string | undefined> }) => (
  <svg viewBox={`0 0 ${COUNT * KEY_W} ${KEY_H}`} preserveAspectRatio="none" aria-hidden="true">
    {whites.map(({ midi, x }) => <rect key={midi} className={`piano-small-white ${hands.get(midi) ?? ''}`} x={x} width={KEY_W} height={KEY_H} />)}
    {blacks.map(({ midi, x }) => <rect key={midi} className={`piano-small-black ${hands.get(midi) ?? ''}`} x={x} width={BLACK_W} height={BLACK_H} />)}
  </svg>
)

interface Props {
  down: WalkNote[] // the notes sounding now
  simple: boolean
  children: ReactNode // all 88 keys, drawn as wide as they need to be
}

export function PianoScroll({ down, simple, children }: Props) {
  const [start, setStart] = useState(START) // the first white key on screen
  const kept = useRef(START)
  const goal = useRef<number | null>(null) // where it is sliding to, so quick presses add up
  const keys = useRef<HTMLDivElement>(null)
  const width = useRef(0) // of the keys on screen
  const small = useRef<HTMLDivElement>(null)
  const grip = useRef(0) // where on the frame it was picked up, in white keys

  const slideTo = (to: number, smooth = false) => {
    goal.current = clampStart(to)
    const still = !smooth || matchMedia('(prefers-reduced-motion: reduce)').matches
    keys.current?.scrollTo({ left: (goal.current / SHOWN) * width.current, behavior: still ? 'instant' : 'smooth' })
  }

  const slideOctave = (way: -1 | 1, smooth = false) => slideTo(octaveFrom(goal.current ?? kept.current, way), smooth)
  const letGo = () => { goal.current = null } // a swipe takes over

  useEffect(() => {
    const at = goal.current ?? kept.current
    // a clicked key is already in sight, and shouldn't slide away from the mouse
    const midis = down.filter((note) => !note.press?.clicked).map((note) => note.midi)
    const to = startFor(at, midis, simple ? 0 : 1) // the grand piano's first and last keys are half off the window
    if (to !== at) slideTo(to, true)
  }, [down, simple])

  // opens at its first place, and stays on the same keys when the window changes size
  useLayoutEffect(() => {
    const el = keys.current
    if (!el) return
    const fit = () => {
      width.current = el.clientWidth
      el.scrollTo({ left: (kept.current / SHOWN) * el.clientWidth, behavior: 'instant' })
    }
    fit()
    const watcher = new ResizeObserver(fit)
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  const onScroll = () => {
    const el = keys.current
    if (!el || el.clientWidth !== width.current) return // the window is changing size
    const at = clampStart((el.scrollLeft / width.current) * SHOWN)
    const whole = Math.round(at)
    kept.current = Math.abs(at - whole) < 0.05 ? whole : at // the browser rounds to pixels, so the ends are rarely exact
    if (kept.current === goal.current) goal.current = null
    setStart(kept.current)
  }

  const keyAt = (e: PointerEvent) => {
    const { left, width } = small.current!.getBoundingClientRect()
    return ((e.clientX - left) / width) * COUNT
  }

  // the frame can be dragged, and a press beside it brings it there first
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const inFrame = keyAt(e) - kept.current
    const held = inFrame >= 0 && inFrame <= SHOWN
    grip.current = held ? inFrame : SHOWN / 2
    if (!held) slideTo(keyAt(e) - grip.current)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) slideTo(keyAt(e) - grip.current)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const at = Math.round(goal.current ?? kept.current)
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, PageDown: octaveFrom(at, -1), PageUp: octaveFrom(at, 1), Home: 0, End: LAST_START }[e.key]
    if (to === undefined) return
    e.preventDefault()
    slideTo(to)
  }

  return (
    <div className="piano">
      {!simple && <span className="piano-name" aria-hidden="true">Spiralis</span>}
      <div className="piano-keys" ref={keys} onScroll={onScroll} onWheel={letGo} onTouchStart={letGo}>{children}</div>
      <div className="piano-move">
        <button type="button" aria-label="An octave lower" disabled={start <= 0} onClick={() => slideOctave(-1, true)}>
          <svg viewBox="0 0 18 28" aria-hidden="true"><path d="M16 2V26L2 14Z" /></svg>
        </button>
        <div
          ref={small} className="piano-small" role="slider" tabIndex={0} aria-label="Keys on screen"
          aria-valuemin={0} aria-valuemax={LAST_START} aria-valuenow={Math.round(start)} aria-valuetext={shownRange(start)}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onKeyDown={onKeyDown}
        >
          <SmallPiano hands={new Map(down.map((note) => [note.midi, note.press?.hand]))} />
          <i className="piano-hidden" style={{ left: 0, width: share(start) }} />
          <i className="piano-hidden" style={{ right: 0, width: share(LAST_START - start) }} />
          <i className="piano-frame" style={{ left: share(start), width: share(SHOWN) }} />
        </div>
        <button type="button" aria-label="An octave higher" disabled={start >= LAST_START} onClick={() => slideOctave(1, true)}>
          <svg viewBox="0 0 18 28" aria-hidden="true"><path d="M2 2V26L16 14Z" /></svg>
        </button>
      </div>
    </div>
  )
}
