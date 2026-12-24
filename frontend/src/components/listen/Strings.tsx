/** Strings.tsx — the six strings, shaking as the scale example plays them */
import { useEffect, useRef } from 'react'

import type { WalkNote } from '../../session/scaleWalk'
import { EDGE_X, fretX, NUT_X, rowY, TUNING, VIEW } from './neck'
import { stringPaths, widthAt, type Pluck } from './stringMotion'

const START = VIEW.x - 20 // the picture is tilted, so the strings run a little past it
const END = EDGE_X + 20

interface Props {
  played: WalkNote[] // the example so far, the last one is sounding now
  hushed: boolean // the example was stopped, so the strings are let go
  capo: number
  gap: number // between two strings
  thickness: number // 1 is the usual
  bridge: number // x where the strings end, which can be off the picture
}

const seconds = () => performance.now() / 1000

export function Strings({ played, hushed, capo, gap, thickness, bridge }: Props) {
  const lines = useRef<(SVGPathElement | null)[]>([])
  const blurs = useRef<(SVGPathElement | null)[]>([])
  const plucks = useRef<Pluck[]>([])
  const frame = useRef(0)

  useEffect(() => {
    const note = played.at(-1)
    if (!note || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const at = seconds()
    for (const pluck of plucks.current) {
      if (pluck.string === note.string) pluck.until = Math.min(pluck.until, at)
    }
    const fret = note.fret - capo
    plucks.current.push({ string: note.string, from: fret ? fretX(fret - 0.5) : NUT_X, at, until: Infinity })

    const end = Math.min(bridge, END)
    // drawn straight to the page: sixty React renders a second would be wasteful
    const draw = () => {
      const now = seconds()
      const moving = plucks.current.filter((p) => now <= p.at || widthAt(p, end, now) > 0)
      TUNING.forEach((_, string) => {
        if (!plucks.current.some((p) => p.string === string)) return
        const own = moving.filter((p) => p.string === string)
        const { line, blur } = stringPaths(own, rowY(string, gap), NUT_X, own.length ? end : END, now)
        lines.current[string]?.setAttribute('d', line)
        blurs.current[string]?.setAttribute('d', own.length ? blur : '')
      })
      plucks.current = moving
      frame.current = moving.length ? requestAnimationFrame(draw) : 0
    }
    if (!frame.current) draw()
    // only a new note plucks a string, moving the capo or changing guitars doesn't
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [played])

  useEffect(() => {
    if (!hushed) return
    const now = seconds()
    for (const pluck of plucks.current) pluck.until = Math.min(pluck.until, now)
  }, [hushed])

  useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])

  return TUNING.map((_, string) => (
    <g key={string} className="fretboard-string" strokeWidth={(2.6 - string * 0.31) * thickness}>
      <path ref={(el) => { blurs.current[string] = el }} fill="var(--string)" stroke="none" opacity={0.2} />
      <path d={`M${START} ${rowY(string, gap)}H${NUT_X}`} />
      <path ref={(el) => { lines.current[string] = el }} d={`M${NUT_X} ${rowY(string, gap)}H${END}`} />
    </g>
  ))
}
