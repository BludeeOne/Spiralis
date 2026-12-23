/**
 * useScaleExample.ts — plays a walk up a scale on a made-up guitar and says
 * which note is sounding, so the fretboard can follow along
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import type { WalkNote } from '../session/scaleWalk'
import { pluck } from './pluck'

const BPM = 100
const NOTE_SEC = 60 / BPM / 2 // eighth notes
const RING_SEC = 2.6 // how long the last notes ring before they fade
const FADE_SEC = 0.9
const STOP_SEC = 0.35 // the softer end when it is stopped halfway
const DAMP_SEC = 0.03 // a string goes quiet this fast when it is played again
const LEAD_SEC = 0.12 // time to get every note ready before the first one
const TAIL_SEC = 0.3 // for the sound to leave the speakers and the room

export interface ScaleExample {
  playing: boolean // still walking up
  ringing: boolean // any of it can still be heard
  note: WalkNote | null // the note being played
  play: (walk: WalkNote[]) => void
  stop: () => void
}

interface Sound {
  ctx: AudioContext
  body: AudioNode
  notes: Map<number, AudioBuffer> // by MIDI note, made the first time each is played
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

function noteBuffer({ ctx, notes }: Sound, midi: number): AudioBuffer {
  let buffer = notes.get(midi)
  if (!buffer) {
    const samples = pluck(ctx.sampleRate, midi)
    buffer = new AudioBuffer({ length: samples.length, sampleRate: ctx.sampleRate })
    buffer.copyToChannel(samples, 0)
    notes.set(midi, buffer)
  }
  return buffer
}

export function useScaleExample(): ScaleExample {
  const [playing, setPlaying] = useState(false)
  const [ringing, setRinging] = useState(false)
  const [note, setNote] = useState<WalkNote | null>(null)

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
    setPlaying(false)
    setNote(null)
    timers.current = [window.setTimeout(() => setRinging(false), (STOP_SEC + TAIL_SEC) * 1000)]
  }, [hush])

  const play = useCallback((walk: WalkNote[]) => {
    hush()
    sound.current ??= makeSound()
    const { ctx, body } = sound.current
    void ctx.resume() // browsers keep sound off until a click

    const volume = new GainNode(ctx)
    volume.connect(body)
    current.current = volume

    const buffers = walk.map(({ midi }) => noteBuffer(sound.current!, midi))
    const start = ctx.currentTime + LEAD_SEC
    const end = start + walk.length * NOTE_SEC
    // timers run on the page's clock, and the speakers are a little behind the audio one
    const at = (time: number, job: () => void) =>
      timers.current.push(window.setTimeout(job, (time - ctx.currentTime + (ctx.outputLatency || 0)) * 1000))

    walk.forEach((played, i) => {
      const time = start + i * NOTE_SEC
      // a string rings until it is played again
      const again = walk.findIndex((n, j) => j > i && n.string === played.string)
      const quiet = again < 0 ? end + RING_SEC : start + again * NOTE_SEC
      const fade = again < 0 ? FADE_SEC : DAMP_SEC

      const string = new GainNode(ctx)
      string.gain.setValueAtTime(1, quiet)
      string.gain.linearRampToValueAtTime(0, quiet + fade)
      const source = new AudioBufferSourceNode(ctx, { buffer: buffers[i] })
      source.connect(string).connect(volume)
      source.start(time)
      source.stop(quiet + fade)
      at(time, () => setNote(played))
    })

    setPlaying(true)
    setRinging(true)
    at(end, () => {
      setPlaying(false)
      setNote(null)
    })
    at(end + RING_SEC + FADE_SEC + TAIL_SEC, () => {
      current.current = null
      setRinging(false)
    })
  }, [hush])

  // leaving the page ends it
  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    void sound.current?.ctx.close()
    sound.current = null
    current.current = null
  }, [])

  return { playing, ringing, note, play, stop }
}
