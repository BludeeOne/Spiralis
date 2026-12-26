/**
 * useSongPlayer.ts — plays a song's chords over and over, like a band behind you. It strums one beat at a
 * time, just before it is due, so the speed, the capo or the chords can change while it plays
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { strumFinder, type Hands } from '../session/chordStrum'
import type { Instrument } from '../session/guitars'
import type { WalkNote } from '../session/scaleWalk'
import type { Tuning } from '../session/tunings'
import type { HistoryItem } from '../types'
import { beatLevel, nextBeat, type Beat } from './songBeat'
import { makeVoice, type Voice, type VoiceName } from './voice'

const LEVEL = 0.6 // a little under a strum you click, to leave room for a solo
const STRUM_SEC = 0.03 // from one string to the next
const ROLL_SEC = 0.012 // from one finger to the next on a piano
const LIFT_SEC = 0.06 // hands leave the keys this long before they play again
const DAMP_SEC = 0.03 // a string goes quiet this fast when it is played again
const KEY_DAMP_SEC = 0.3
const STOP_SEC = 0.35
const TAIL_SEC = 0.3 // for the sound to leave the speakers and the room
const LEAD_SEC = 0.12
const TICK_MS = 50
const AHEAD_SEC = 0.25 // how long before its time a beat is made ready
const HIDDEN_AHEAD_SEC = 2.2 // browsers let a page in the background look at the clock only once a second

export interface PlayableSong {
  chords: HistoryItem[]
  instrument: Instrument
  tuning: Tuning
  capo: number
  frets: number
  bpm: number
}

export interface SongPlayer {
  playing: boolean
  ringing: boolean // any of it can still be heard
  at: number | null // the chord sounding now, by its place in the song
  play: () => void // from the first chord, also when another song was playing
  stop: () => void
}

interface Sounding {
  string: number
  gain: GainNode
  source: AudioBufferSourceNode
}

/** Give onError the same function every time, or the chords load again. */
export function useSongPlayer({ chords, instrument, tuning, capo, frets, bpm }: PlayableSong, onError: (err: unknown) => void): SongPlayer {
  const [phase, setPhase] = useState<'playing' | 'stopping' | null>(null)
  const [at, setAt] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const [take, setTake] = useState(0) // counts up with every play()
  const playing = phase === 'playing'
  const piano = instrument === 'piano'

  const sound = useRef<{ ctx: AudioContext; voices: Partial<Record<VoiceName, Voice>> } | null>(null)
  const speed = useRef(bpm)
  speed.current = bpm

  // what the next beat is played from; the old chords go on until the new ones have loaded
  const band = useRef<{ instrument: Instrument; strums: WalkNote[][] } | null>(null)
  const finder = useRef<{ hands: Hands; find: ReturnType<typeof strumFinder> } | null>(null)

  const stop = useCallback(() => setPhase((now) => (now === 'playing' ? 'stopping' : now)), [])

  const play = () => {
    if (!chords.length) return
    // made in the click itself: browsers keep sound off until then
    sound.current ??= { ctx: new AudioContext(), voices: {} }
    void sound.current.ctx.resume()
    setTake((n) => n + 1)
    setReady(false)
    setAt(null)
    setPhase('playing')
  }

  useEffect(() => {
    if (!playing) return
    if (!chords.length) return stop()

    const known = finder.current?.hands
    if (!known || known.piano !== piano || known.tuning !== tuning || known.capo !== capo || known.frets !== frets) {
      const hands = { piano, tuning, capo, frets }
      finder.current = { hands, find: strumFinder(hands) }
    }
    let stale = false
    Promise.all(chords.map(finder.current!.find)).then(
      (strums) => {
        if (stale) return
        band.current = { instrument, strums }
        setReady(true)
      },
      (err) => {
        if (stale) return
        finder.current = null // or it would remember the failure
        onError(err)
        stop()
      },
    )
    return () => { stale = true }
  }, [playing, take, chords, instrument, piano, tuning, capo, frets, onError, stop])

  useEffect(() => {
    if (!playing || !ready) return
    const { ctx, voices } = sound.current!
    const voiceOf = (name: Instrument) => voices[name] ??= makeVoice(ctx, name)
    // making a note's sound takes a moment, so it is done before the chord is due
    const prepare = (chord: number) => {
      const { instrument: name, strums } = band.current!
      strums[chord % strums.length].forEach(voiceOf(name).buffer)
    }
    prepare(0)

    const timers = new Set<number>()
    let place: Beat = { chord: 0, beat: 0 }
    let due = ctx.currentTime + LEAD_SEC
    let sounding: Sounding[] = []

    const fade = ({ gain, source }: Sounding, from: number, sec: number) => {
      gain.gain.setValueAtTime(gain.gain.value, from)
      gain.gain.linearRampToValueAtTime(0, from + sec)
      source.stop(from + sec)
    }

    const strum = ({ chord, beat }: Beat, time: number) => {
      const { instrument: name, strums } = band.current!
      const keys = name === 'piano'
      const voice = voiceOf(name)
      const notes = strums[chord]
      const level = LEVEL * beatLevel(beat, keys) * (keys ? Math.sqrt(3 / Math.max(3, notes.length)) : 1)

      if (level) {
        const starts = notes.map((note, i) => ({ note, start: time + i * (keys ? ROLL_SEC : STRUM_SEC) }))
        // a string rings until it is played again, or until a chord that leaves it out
        for (const old of sounding) {
          const again = starts.find(({ note }) => note.string === old.string)?.start ?? time
          fade(old, keys ? time - LIFT_SEC : again, keys ? KEY_DAMP_SEC : DAMP_SEC)
        }
        sounding = starts.map(({ note, start }) => {
          const gain = new GainNode(ctx, { gain: level })
          const source = new AudioBufferSourceNode(ctx, { buffer: voice.buffer(note) })
          source.connect(gain).connect(voice.input)
          source.start(start)
          return { string: note.string, gain, source }
        })
      }

      if (beat === 1) prepare(chord + 1)
      if (beat) return
      // the speakers are a little behind the audio clock
      const timer = window.setTimeout(() => {
        timers.delete(timer)
        setAt(chord)
      }, (time - ctx.currentTime + (ctx.outputLatency || 0)) * 1000)
      timers.add(timer)
    }

    const tick = () => {
      const { currentTime } = ctx
      if (due < currentTime) due = currentTime + LEAD_SEC // it was held up: go on from here, not all at once
      while (due < currentTime + (document.hidden ? HIDDEN_AHEAD_SEC : AHEAD_SEC)) {
        const count = band.current!.strums.length
        if (place.chord >= count) place = { chord: 0, beat: 0 } // the song got shorter
        strum(place, due)
        place = nextBeat(place, count)
        due += 60 / speed.current
      }
    }
    tick()
    const clock = window.setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', tick)

    return () => {
      clearInterval(clock)
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', tick)
      if (ctx.state === 'closed') return
      sounding.forEach((note) => fade(note, ctx.currentTime, STOP_SEC))
    }
  }, [playing, ready])

  useEffect(() => {
    if (phase !== 'stopping') return
    setAt(null)
    setReady(false)
    const timer = window.setTimeout(() => setPhase(null), (STOP_SEC + TAIL_SEC) * 1000)
    return () => clearTimeout(timer)
  }, [phase])

  // leaving the page ends it
  useEffect(() => () => {
    void sound.current?.ctx.close()
    sound.current = null
  }, [])

  return { playing, ringing: phase !== null, at, play, stop }
}
