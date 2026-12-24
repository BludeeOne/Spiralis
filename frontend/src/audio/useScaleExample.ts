/**
 * useScaleExample.ts — plays a walk up a scale, or strums chords, on a made-up guitar
 * and says which notes it has played, so the fretboard can follow along
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import type { WalkNote } from '../session/scaleWalk'
import { pluck } from './pluck'
import { strumTimes, walkTimes, type Timing } from './timing'

const BPM = 100
const NOTE_SEC = 60 / BPM / 2 // eighth notes
const STRUM_LEVEL = 0.65 // six strings at once would be too loud for the speakers and crackle
const STRUM_SEC = 0.035 // from one string to the next in a strum
const CHORD_SEC = 0.9 // from one chord to the next in a progression
const RING_SEC = 2.6 // how long the last notes ring before they fade
const FADE_SEC = 0.9
const STOP_SEC = 0.35 // the softer end when it is stopped halfway
const DAMP_SEC = 0.03 // a string goes quiet this fast when it is played again
const LEAD_SEC = 0.12 // time to get every note ready before the first one
const TAIL_SEC = 0.3 // for the sound to leave the speakers and the room

export interface ScaleExample {
  playing: boolean // still walking up
  ringing: boolean // any of it can still be heard
  hushed: boolean // stopped halfway, now fading
  played: WalkNote[] // the notes so far, in order; kept until the next play
  play: (walk: WalkNote[]) => void
  strum: (chord: WalkNote[]) => void
  strumAll: (chords: WalkNote[][]) => void
  stop: () => void
}

interface Sound {
  ctx: AudioContext
  body: AudioNode
  notes: Map<string, AudioBuffer> // by MIDI note and fret, made the first time each is played
}

// a little wood: two resonances of a guitar's body and a softer top end
function makeSound(): Sound {
  const ctx = new AudioContext()
  const body = new BiquadFilterNode(ctx, { type: 'peaking', frequency: 110, Q: 1.2, gain: 4 })
  body
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 215, Q: 1.4, gain: 3 }))
    .connect(new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 4500, gain: -7 }))
    .connect(new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 4 }))
    .connect(ctx.destination)
  return { ctx, body, notes: new Map() }
}

function noteBuffer({ ctx, notes }: Sound, { midi, fret }: WalkNote): AudioBuffer {
  const key = `${midi} ${fret}`
  let buffer = notes.get(key)
  if (!buffer) {
    const samples = pluck(ctx.sampleRate, midi, fret)
    buffer = new AudioBuffer({ length: samples.length, sampleRate: ctx.sampleRate })
    buffer.copyToChannel(samples, 0)
    notes.set(key, buffer)
  }
  return buffer
}

export function useScaleExample(): ScaleExample {
  const [phase, setPhase] = useState<'playing' | 'ringing out' | 'hushed' | null>(null)
  const [played, setPlayed] = useState<WalkNote[]>([])

  const sound = useRef<Sound | null>(null)
  const current = useRef<GainNode | null>(null) // the volume of the example being played
  const timers = useRef<number[]>([])

  // fades out what is still ringing, instead of cutting it off
  const hush = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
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

  const start = useCallback(({ notes, length }: Timing, level: number) => {
    hush()
    sound.current ??= makeSound()
    const { ctx, body } = sound.current
    void ctx.resume() // browsers keep sound off until a click

    const volume = new GainNode(ctx)
    volume.connect(body)
    current.current = volume

    const buffers = notes.map(({ note }) => noteBuffer(sound.current!, note))
    const first = ctx.currentTime + LEAD_SEC
    const end = first + length
    // timers run on the page's clock, and the speakers are a little behind the audio one
    const at = (time: number, job: () => void) =>
      timers.current.push(window.setTimeout(job, (time - ctx.currentTime + (ctx.outputLatency || 0)) * 1000))

    notes.forEach(({ at: offset, until }, i) => {
      const time = first + offset
      const quiet = until === null ? end + RING_SEC : first + until
      const fade = until === null ? FADE_SEC : DAMP_SEC

      const string = new GainNode(ctx)
      string.gain.setValueAtTime(level, time)
      string.gain.setValueAtTime(level, quiet)
      string.gain.linearRampToValueAtTime(0, quiet + fade)
      const source = new AudioBufferSourceNode(ctx, { buffer: buffers[i] })
      source.connect(string).connect(volume)
      source.start(time)
      source.stop(quiet + fade)
      at(time, () => setPlayed(notes.slice(0, i + 1).map(({ note }) => note)))
    })

    setPlayed([])
    at(end, () => setPhase('ringing out'))
    at(end + RING_SEC + FADE_SEC + TAIL_SEC, () => {
      current.current = null
      setPhase(null)
    })
  }, [hush])

  const play = useCallback((walk: WalkNote[]) => {
    start(walkTimes(walk, NOTE_SEC), 1)
    setPhase('playing')
  }, [start])

  // 'playing' is only for the scale, whose button turns into Stop
  const strumAll = useCallback((chords: WalkNote[][]) => {
    start(strumTimes(chords, CHORD_SEC, STRUM_SEC), STRUM_LEVEL)
    setPhase('ringing out')
  }, [start])
  const strum = useCallback((chord: WalkNote[]) => strumAll([chord]), [strumAll])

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
    played, play, strum, strumAll, stop,
  }
}
