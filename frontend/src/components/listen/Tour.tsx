/** Tour.tsx — shows someone new around the Listen page: a card at a time beside the part it's about, with the rest dimmed.
    The page keeps working under it, so each stop can be tried out right there */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { usePhone } from '../../session/usePhone'
import type { KeyInfo } from '../../types'
import { star } from './star'
import { around, placeCard, scrollFor, widen, type Box, type CardPlace } from './tourPlace'

const STAR = star(.17)
const TRAIL = [[8, 16], [38, 7]] // a star for each stop

interface Step {
  stop: number | null // null before the first one
  spot?: string // what stays lit
  sky?: boolean // the light fades out softly, and the card goes to the right if there is room
  title: string
  text: ReactNode
  next?: string // left out when the page itself has to be used to go on
}

function stepsFor(keyInfo: KeyInfo | null, phone: boolean): Step[] {
  const press = phone ? 'Tap' : 'Click'
  const chart = phone ? '.sky' : '.sky svg' // on a computer the sky's box reaches under the panels beside it
  const home = keyInfo && keyInfo.name.split(' ')[0] + (keyInfo.mode === 'minor' ? 'm' : '')

  return [
    { stop: null, title: 'New here?', text: 'Let me show you around! A few quick stops, and you can skip any time.', next: 'Show me' },
    keyInfo ? {
      stop: 0, spot: chart, sky: true, title: 'Look, it lit up!', next: 'Next',
      text: <>The <b className="tour-now">green star</b> is your chord. The bright stars it points to are good to play next. <b className="mood-bright">Red sounds bright</b>, <b className="mood-moody">purple sounds moody</b>.</>,
    } : {
      stop: 0, spot: chart, sky: true, title: 'This is the star chart',
      text: <>Every star is a chord, and chords that sit close together sound good together. <b>{press} any star!</b></>,
    },
    {
      stop: 0, spot: '.key-name, .now-chord.mood-home .chord-name', title: `${home} is your home`, next: 'Next',
      text: <>Your key is {keyInfo?.name}, so <b>{home} is home</b>: the chord a song keeps coming back to. Wander off to other chords, land on {home} again, and it feels finished. Look for it in <b>gold</b>.</>,
    },
    {
      stop: 1, spot: '.now-chord :is(.chord-shapes, .chord-turn)', title: 'Here’s how to play it', next: 'Done',
      text: <>{'The dots show where your fingers go. '}<b>Press the arrow</b> to see another way to play the same chord.</>,
    },
  ]
}

interface Props {
  keyInfo: KeyInfo | null // null until there is a chord to show around with
  simple: boolean
  onEnd: () => void
}

export function Tour({ keyInfo, simple, onEnd }: Props) {
  const phone = usePhone()
  const [reached, setReached] = useState(0)
  const at = keyInfo ? reached : Math.min(reached, 1) // back to the star chart if the song gets cleared
  const steps = stepsFor(keyInfo, phone)
  const { stop, spot, sky = false, title, text, next } = steps[at]

  const card = useRef<HTMLDivElement>(null)
  const [lit, setLit] = useState<Box | null>(null)
  const [place, setPlace] = useState<CardPlace | null>(null)

  const measure = useCallback((scroll = false) => {
    if (!card.current) return
    const boxes = () => (spot ? [...document.querySelectorAll(spot)] : []).map((part) => part.getBoundingClientRect())
    let parts = boxes()
    const view = { width: document.documentElement.clientWidth, height: innerHeight }
    const size = { width: card.current.offsetWidth, height: card.current.offsetHeight }
    if (!parts.length) {
      setLit(null)
      setPlace({ left: scrollX + (view.width - size.width) / 2, top: scrollY + (view.height - size.height) / 2, side: null, reach: 0 })
      return
    }
    if (scroll && placeCard(around(parts), size, view, sky).side !== 'beside') {
      scrollBy({ top: scrollFor(around(parts), size, view), behavior: 'instant' })
      parts = boxes()
    }
    // from the window to the page, so that both scroll along with it
    const box = around(parts)
    const next = placeCard(box, size, view, sky)
    const light = widen(box, sky ? 0 : 10, view)
    setLit({ ...light, left: light.left + scrollX, top: light.top + scrollY })
    setPlace({ ...next, left: next.left + scrollX, top: next.top + scrollY })
  }, [spot, sky])

  // the title changes with every card, also when only its words do
  useLayoutEffect(() => {
    measure(true)
    card.current?.focus({ preventScroll: true }) // a screen reader reads the new card

    const observer = new ResizeObserver(() => measure())
    for (const part of [card.current, document.querySelector('.board'), ...(spot ? document.querySelectorAll(spot) : [])]) if (part) observer.observe(part)
    const onResize = () => measure()
    addEventListener('resize', onResize)
    return () => {
      observer.disconnect()
      removeEventListener('resize', onResize)
    }
  }, [spot, title, measure])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onEnd()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onEnd])

  const last = at === steps.length - 1

  return (
    <div className={simple ? 'tour simple' : 'tour'}>
      <div className={`tour-light ${lit ? sky ? 'soft' : '' : 'none'}`} style={lit ?? undefined} />
      <div ref={card} className="tour-card" role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1}
        style={place ? { left: place.left, top: place.top } : undefined}>
        {place?.side && (
          <svg className={`tour-thread ${place.side}`} viewBox="-12 -12 24 42" aria-hidden="true" style={place.side === 'beside' ? { top: place.reach } : { left: place.reach }}>
            <path d="M0 14V30" /><path className="tour-star" d={STAR} transform="scale(11)" />
          </svg>
        )}
        <h2 id="tour-title">{title}</h2>
        <p id="tour-text">{text}</p>
        <div className="tour-row">
          {stop !== null && (
            <svg className="tour-trail" viewBox="0 0 46 24" role="img" aria-label={`Stop ${stop + 1} of ${TRAIL.length}`}>
              {TRAIL.slice(1).map(([x, y], i) => {
                const [fromX, fromY] = TRAIL[i], rise = (y - fromY) * .27
                return <path key={x} className={i < stop ? 'done' : undefined} d={`M${fromX + 8} ${fromY + rise}L${x - 8} ${y - rise}`} />
              })}
              {TRAIL.map(([x, y], i) => (
                <path key={x} className={`tour-star ${i === stop ? 'now' : i < stop ? 'done' : ''}`} d={STAR} transform={`translate(${x} ${y}) scale(${i === stop ? 8 : i < stop ? 6 : 4})`} />
              ))}
            </svg>
          )}
          {!last && <button type="button" className="tour-skip" onClick={onEnd}>Skip</button>}
          {next && <button type="button" className="tour-next" onClick={last ? onEnd : () => setReached(at + 1)}>{next}</button>}
        </div>
      </div>
    </div>
  )
}
