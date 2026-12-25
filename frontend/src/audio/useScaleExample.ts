/**
 * useScaleExample.ts — plays a walk up a scale, or chords, on a made-up guitar or piano
 * and says which notes it has played, so the fretboard and the keys can follow along
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import type { Instrument } from '../session/guitars'
import type { WalkNote } from '../session/scaleWalk'
import { keyTimes, strumTimes, walkTimes, type Timing } from './timing'
import { makeVoice, type Voice, type VoiceName } from './voice'

const BPM = 100
const NOTE_SEC = 60 / BPM / 2 // eighth notes
const STRUM_LEVEL = 0.65 // six strings at once would be too loud for the speakers and crackle
const STRUM_SEC = 0.035 // from one string to the next in a strum
const ROLL_SEC = 0.019 // from one finger to the next in a piano chord
const LIFT_SEC = 0.06 // hands leave the keys this long before the next chord
const CHORD_SEC = 0.9 // from one chord to the next in a progression
const RING_SEC = 2.6 // how long the last notes ring before they fade
const FADE_SEC = 0.9
const STOP_SEC = 0.35 // the softer end when it is stopped halfway
const DAMP_SEC = 0.03 // a string goes quiet this fast when it is played again
const KEY_DAMP_SEC = 0.3 // a key that is let go takes longer
const HOLD_SEC = 4 // the longest a clicked key rings
const MIN_HOLD_SEC = 0.4 // so a quick click is still a note
const QUICK_LEAD_SEC = 0.01 // a clicked key has to answer at once
const LEAD_SEC = 0.12 // time to get every note ready before the first one
const TAIL_SEC = 0.3 // for the sound to leave the speakers and the room

export interface ScaleExample {
  playing: boolean // still walking up
  ringing: boolean // any of it can still be heard
  hushed: boolean // stopped halfway, now fading
  played: WalkNote[] // the notes so far, in order; kept until the next play
  down: WalkNote[] // the ones sounding now
  play: (walk: WalkNote[]) => void
  strum: (chord: WalkNote[]) => void
  strumAll: (chords: WalkNote[][]) => void
  stop: () => void
  hold: (note: WalkNote) => void // one key, until it is let go
  letGo: () => void
}

interface Sound {
  ctx: AudioContext
  voices: Partial<Record<VoiceName, Voice>>
}

export function useScaleExample(instrument: Instrument): ScaleExample {
  const piano = instrument === 'piano'
  const [phase, setPhase] = useState<'playing' | 'ringing out' | 'hushed' | null>(null)
  const [played, setPlayed] = useState<WalkNote[]>([])
  const [down, setDown] = useState<WalkNote[]>([])

  const sound = useRef<Sound | null>(null)
  const current = useRef<GainNode | null>(null) // the volume of the example being played
  const timers = useRef<number[]>([])
  const heldSince = useRef(0)

  // fades out what is still ringing, instead of cutting it off
  const hush = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setDown([])
    const volume = current.current
    if (!volume) return
    const now = volume.context.currentTime
    volume.gain.setValueAtTime(1, now)
    volume.gain.linearRampToValueAtTime(0, now + STOP_SEC)
    current.current = null
  }, [])

  const stop = useCallback(() => {
    if (!current.current) return
    hush()
    setPhase('hushed')
    timers.current = [window.setTimeout(() => setPhase(null), (STOP_SEC + TAIL_SEC) * 1000)]
  }, [hush])

  const start = useCallback((name: VoiceName, { notes, length }: Timing, level: number, leadSec = LEAD_SEC, ringSec = RING_SEC) => {
    hush()
    sound.current ??= { ctx: new AudioContext(), voices: {} }
    const { ctx, voices } = sound.current
    const voice = voices[name] ??= makeVoice(ctx, name)
    void ctx.resume() // browsers keep sound off until a click

    const volume = new GainNode(ctx)
    volume.connect(voice.input)
    current.current = volume

    const ways = new Map<number, AudioNode>() // from each string to the volume
    const wayOut = (string: number) => {
      let way = ways.get(string)
      if (!way) {
        const own = voice.eachString?.()
        own?.output.connect(volume)
        way = own?.input ?? volume
        ways.set(string, way)
      }
      return way
    }

    const buffers = notes.map(({ note }) => voice.buffer(note))
    const first = ctx.currentTime + leadSec
    const end = first + length
    // timers run on the page's clock, and the speakers are a little behind the audio one
    const at = (time: number, job: () => void) =>
      timers.current.push(window.setTimeout(job, (time - ctx.currentTime + (ctx.outputLatency || 0)) * 1000))

    notes.forEach(({ note, at: offset, until }, i) => {
      const time = first + offset
      const quiet = until === null ? end + ringSec : first + until
      const fade = until === null ? FADE_SEC : piano ? KEY_DAMP_SEC : DAMP_SEC

      const string = new GainNode(ctx)
      string.gain.setValueAtTime(level, time)
      string.gain.setValueAtTime(level, quiet)
      string.gain.linearRampToValueAtTime(0, quiet + fade)
      const source = new AudioBufferSourceNode(ctx, { buffer: buffers[i] })
      source.connect(string).connect(wayOut(note.string))
      source.start(time)
      source.stop(quiet + fade)
      at(time, () => {
        setPlayed(notes.slice(0, i + 1).map(({ note }) => note))
        setDown((now) => [...now, notes[i].note])
      })
      at(quiet, () => setDown((now) => now.filter((note) => note !== notes[i].note)))
    })

    setPlayed([])
    at(end, () => setPhase('ringing out'))
    at(end + ringSec + FADE_SEC + TAIL_SEC, () => {
      current.current = null
      setPhase(null)
    })
  }, [hush, piano])

  const play = useCallback((walk: WalkNote[]) => {
    // one note at a time can take overdrive, whole chords stay clean
    const name = instrument === 'electric' ? 'overdrive' : instrument
    start(name, (piano ? keyTimes : walkTimes)(walk, NOTE_SEC), 1)
    setPhase('playing')
  }, [instrument, piano, start])

  // 'playing' is only for the scale, whose button turns into Stop
  const strumAll = useCallback((chords: WalkNote[][]) => {
    if (piano) {
      const fingers = Math.max(...chords.map((chord) => chord.length))
      start(instrument, strumTimes(chords, CHORD_SEC, ROLL_SEC, LIFT_SEC), Math.sqrt(3 / Math.max(3, fingers))) // more fingers, each one quieter
    } else {
      start(instrument, strumTimes(chords, CHORD_SEC, STRUM_SEC), STRUM_LEVEL)
    }
    setPhase('ringing out')
  }, [instrument, piano, start])
  const strum = useCallback((chord: WalkNote[]) => strumAll([chord]), [strumAll])

  const hold = useCallback((note: WalkNote) => {
    start(instrument, { notes: [{ note, at: 0, until: null }], length: 0 }, 1, QUICK_LEAD_SEC, HOLD_SEC)
    heldSince.current = performance.now()
    setPhase('ringing out')
  }, [instrument, start])
  const letGo = useCallback(() => {
    const early = MIN_HOLD_SEC * 1000 - (performance.now() - heldSince.current)
    if (early > 0) timers.current.push(window.setTimeout(stop, early))
    else stop()
  }, [stop])

  // leaving the page ends it
  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    void sound.current?.ctx.close()
    sound.current = null
    current.current = null
  }, [])

  return {
    playing: phase === 'playing',
    ringing: phase !== null,
    hushed: phase === 'hushed',
    played, down, play, strum, strumAll, stop, hold, letGo,
  }
}
