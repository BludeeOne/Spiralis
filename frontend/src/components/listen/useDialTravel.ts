/** useDialTravel.ts — moves the view of the sky to a new key: it zooms out, travels around, and zooms in */
import { useEffect, useRef, useState } from 'react'

import { stepAngle, turnBetween, type DialPlace } from './dialLayout'

const TRAVEL = 1700 // ms
const ZOOM = .32 // the part of the trip each zoom takes

const ease = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const between = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))))

/** Where the view is right now. No step is no key yet, which shows all of the sky. It can also go there at once, without the trip. */
export function useDialTravel(step: number | null, atOnce: boolean): DialPlace {
  const [place, setPlace] = useState<DialPlace>(() => ({ angle: stepAngle(step ?? 0), lift: step === null ? 1 : 0 }))
  const current = useRef(place) // where a trip starts, also when it cuts another one short
  const lastStep = useRef(step)

  useEffect(() => {
    if (step === lastStep.current) return
    const hadKey = lastStep.current !== null
    lastStep.current = step

    const go = (next: DialPlace) => { current.current = next; setPlace(next) }
    // the first key only zooms in and losing the key only zooms out, with nowhere to travel from or to
    const start = hadKey || step === null ? current.current : { ...current.current, angle: stepAngle(step) }
    const turn = step === null ? 0 : turnBetween(start.angle, stepAngle(step))
    const end = { angle: start.angle + turn, lift: step === null ? 1 : 0 }

    if (atOnce || matchMedia('(prefers-reduced-motion: reduce)').matches) { go(end); return }

    const [from, to] = step === null ? [0, ZOOM] : hadKey ? [0, 1] : [1 - ZOOM, 1]
    let began: number | null = null
    let frame = requestAnimationFrame(function move(now) {
      began ??= now
      const t = from + (now - began) / TRAVEL
      if (t >= to) { go(end); return }

      const out = start.lift + (1 - start.lift) * between(t, 0, ZOOM)
      go({ angle: start.angle + turn * between(t, .18, .82), lift: t < 1 - ZOOM ? out : 1 - between(t, 1 - ZOOM, 1) })
      frame = requestAnimationFrame(move)
    })
    return () => cancelAnimationFrame(frame)
  }, [step, atOnce])

  return place
}
