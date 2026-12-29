/** Tour.tsx — shows someone new around the Listen page: a card at a time beside the part it's about, with the rest dimmed.
    The page keeps working under it, so each stop can be tried out right there */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { usePhone } from '../../session/usePhone'
import type { KeyInfo, Settings } from '../../types'
import type { PhoneTab } from './phoneTab'
import { star } from './star'
import { around, placeCard, scrollFor, widen, type Box, type CardPlace } from './tourPlace'

const STAR = star(.17)
const TRAIL = [[8, 16], [38, 7], [66, 17], [97, 9], [126, 15]] // a star for each stop

interface Step {
  stop: number | null // null before the first one
  spot?: string // what stays lit
  sky?: boolean // the light fades out softly, and the card goes to the right if there is room
  tab?: PhoneTab // where it is on a phone, if not on the star chart
  switches?: [keyof Settings, string][] // nothing is dimmed then, to see what they do
  title: string
  text: ReactNode
  next?: string // left out when the page itself has to be used to go on
  needsKey?: boolean // passed over while there is no chord to show it with
}

function stepsFor(keyInfo: KeyInfo | null, { phone, piano, hadSong, stuck }: { phone: boolean; piano: boolean; hadSong: boolean; stuck: boolean }): Step[] {
  const press = phone ? 'Tap' : 'Click'
  const chart = phone ? '.sky' : '.sky svg' // on a computer the sky's box reaches under the panels beside it
  const homeNote = keyInfo?.name.split(' ')[0]
  const home = keyInfo?.mode === 'minor' ? `${homeNote}m` : homeNote

  return [
    { stop: null, title: 'New here?', text: 'Let me show you around! Five quick stops, and you can skip any time.', next: 'Show me' },
    keyInfo ? {
      stop: 0, spot: chart, sky: true, title: hadSong ? 'This is the star chart' : 'Look, it lit up!', next: 'Next',
      text: <>{hadSong && 'Every star is a chord. '}The <b className="tour-now">green star</b> is your chord. The bright stars it points to are good to play next. <b className="mood-bright">Red sounds bright</b>, <b className="mood-moody">purple sounds moody</b>.</>,
    } : {
      stop: 0, spot: chart, sky: true, title: 'This is the star chart', next: stuck ? 'Next' : undefined,
      text: <>Every star is a chord, and chords that sit close together sound good together. {stuck ? 'Something isn’t working right now, but I can still show you the rest.' : <b>{press} any star!</b>}</>,
    },
    {
      stop: 0, spot: '.key-name, .now-chord.mood-home .chord-name', title: `${home} is your home`, next: 'Next', needsKey: true,
      text: <>Your key is {keyInfo?.name}, so <b>{home} is home</b>: the chord a song keeps coming back to. Wander off to other chords, land on {home} again, and it feels finished. Look for it in <b>gold</b>.</>,
    },
    {
      stop: 1, spot: '.now-chord :is(.chord-shapes, .chord-turn)', title: 'Here’s how to play it', next: 'Next', needsKey: true,
      text: <>{'The dots show where your fingers go. '}<b>Press the arrow</b> to see another way to play the same chord.</>,
    },
    piano ? {
      stop: 2, spot: '.fretboard-bar, .piano-stage', title: 'Your whole piano', next: 'Next',
      text: <><b>Click a key</b> to hear it. Pick a scale above, and the keys that fit light up.</>,
    } : !keyInfo ? {
      stop: 2, spot: '.guitar-space .caption-box', tab: 'fretboard', title: 'Your whole fretboard', next: 'Next',
      text: 'Once you play a chord, every note that fits your key shows up here.',
    } : {
      stop: 2, spot: '.fretboard-bar, .neck-space', tab: 'fretboard', title: 'Your whole fretboard', next: 'Next',
      text: <>Every dot fits your key. <b>Gold</b> is {homeNote}, your home note. <b className="tour-hear">Press Hear it!</b></>,
    },
    {
      stop: 3, spot: '.fretboard-bar, .neck-space, .piano-stage', tab: 'fretboard', title: 'Too much to look at?', next: 'Next', needsKey: !piano, switches: [['simple_guitar', 'Simplify instrument']],
      text: <>Try the simple look. <b>Flip it and see!</b> It’s always in your settings.</>,
    },
    {
      stop: 4, spot: '.listen-button', title: 'Your turn!', next: 'Done',
      text: <>Press <b>{phone ? 'the microphone' : 'Start listening'}</b> and play. Spiralis names your chords and finds your key as you go.</>,
    },
  ]
}

interface Props {
  keyInfo: KeyInfo | null // null until there is a chord to show around with
  piano: boolean
  tab: PhoneTab
  settings: Settings
  onSetting: (name: keyof Settings, on: boolean) => void
  listening: boolean
  stuck: boolean // the page shows an error, so tapping a star may not get a chord
  onEnd: () => void
}

export function Tour({ keyInfo, piano, tab, settings, onSetting, listening, stuck, onEnd }: Props) {
  const phone = usePhone()
  const navigate = useNavigate()
  const [hadSong] = useState(keyInfo !== null) // then there is no star to ask for
  const [reached, setReached] = useState(0)
  const steps = stepsFor(keyInfo, { phone, piano, hadSong, stuck })
  const at = !keyInfo && steps[reached].needsKey ? 1 : reached // back to the star chart if the song gets cleared
  const { stop, spot, sky = false, switches, title, text, next } = steps[at]
  const trying = switches !== undefined // flipping one moves the page, so the card holds on to the window instead
  const tabOf = (step: Step) => step.tab ?? 'chart'
  const here = !phone || tab === tabOf(steps[at]) // on another tab it waits for you to come back

  const card = useRef<HTMLDivElement>(null)
  const [lit, setLit] = useState<Box | null>(null)
  const [place, setPlace] = useState<CardPlace | null>(null)
  const [bottom, setBottom] = useState(0) // the card's, from the bottom of the window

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
    setBottom(view.height - next.top - size.height)
    setPlace({ ...next, left: next.left + scrollX, top: next.top + scrollY })
  }, [spot, sky])

  // the title changes with every card, also when only its words do
  useLayoutEffect(() => {
    measure(true)
    card.current?.focus({ preventScroll: true }) // a screen reader reads the new card

    const observer = new ResizeObserver(() => measure())
    if (!trying) for (const part of [card.current, document.querySelector('.board'), ...(spot ? document.querySelectorAll(spot) : [])]) if (part) observer.observe(part)
    const onResize = () => measure()
    addEventListener('resize', onResize)
    return () => {
      observer.disconnect()
      removeEventListener('resize', onResize)
    }
  }, [spot, title, here, trying, measure])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onEnd()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onEnd])

  const last = at === steps.length - 1

  // the last stop asks for it
  useEffect(() => {
    if (last && listening) onEnd()
  })

  const goOn = () => {
    const to = steps.findIndex((step, i) => i > at && (keyInfo || !step.needsKey))
    if (phone && tabOf(steps[to]) !== tab) navigate({ hash: tabOf(steps[to]) }, { replace: true })
    setReached(to)
  }

  if (!here) return null

  return (
    <div className="tour">
      <div className={`tour-light ${trying ? 'off' : !lit ? 'none' : sky ? 'soft' : ''}`} style={lit ?? undefined} />
      <div ref={card} className="tour-card" role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1}
        style={!place ? undefined : trying ? { position: 'fixed', left: place.left, bottom } : { left: place.left, top: place.top }}>
        {place?.side && !trying && (
          <svg className={`tour-thread ${place.side}`} viewBox="-12 -12 24 42" aria-hidden="true" style={place.side === 'beside' ? { top: place.reach } : { left: place.reach }}>
            <path d="M0 14V30" /><path className="tour-star" d={STAR} transform="scale(11)" />
          </svg>
        )}
        <h2 id="tour-title">{title}</h2>
        <p id="tour-text">{text}</p>
        {switches?.map(([name, label]) => (
          <label key={name}>
            {label}
            <input type="checkbox" role="switch" checked={settings[name]} onChange={(e) => onSetting(name, e.target.checked)} />
          </label>
        ))}
        <div className="tour-row">
          {stop !== null && (
            <svg className="tour-trail" viewBox="0 0 134 24" role="img" aria-label={`Stop ${stop + 1} of ${TRAIL.length}`}>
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
          {next && <button type="button" className="tour-next" onClick={last ? onEnd : goOn}>{next}</button>}
        </div>
      </div>
    </div>
  )
}
