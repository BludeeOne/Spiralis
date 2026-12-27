/** keySynth.ts — the Rhodes under a real keyboard: every note starts the moment its key goes down, and as many ring at once as you play */
import { keyNote } from '../session/keyNotes'
import { makeVoice } from './voice'

const LEVEL = 0.65 // leaves room for two full hands
const DAMP_SEC = 0.3 // a key that is let go
const CLOSE_SEC = 0.5
const MIDDLE_C = 60
const READY = 24 // notes to each side of it

export interface KeySynth {
  start: (midi: number, force: number) => void
  end: (midi: number) => void
  close: () => void
}

/** onRinging hears when the first note starts and when the last one is gone. */
export function keySynth(onRinging: (ringing: boolean) => void): KeySynth {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const voice = makeVoice(ctx, 'piano')
  const down = new Map<number, { source: AudioBufferSourceNode; gain: GainNode }>()
  let ringing = 0

  // making a note's sound takes long enough to hear in a chord, so they are made while nothing else happens
  const wanted = Array.from({ length: 2 * READY + 1 }, (_, i) => MIDDLE_C + (i % 2 ? 1 : -1) * Math.ceil(i / 2)) // the middle first
  let idle = requestIdleCallback(function prepare() {
    voice.buffer(keyNote(wanted.shift()!))
    if (wanted.length) idle = requestIdleCallback(prepare)
  })

  // browsers keep sound off until the first click on the page
  const wake = () => void ctx.resume()
  wake()
  document.addEventListener('click', wake)

  const end = (midi: number) => {
    const note = down.get(midi)
    if (!note) return
    down.delete(midi)
    const now = ctx.currentTime
    note.gain.gain.setValueAtTime(note.gain.gain.value, now)
    note.gain.gain.linearRampToValueAtTime(0, now + DAMP_SEC)
    note.source.stop(now + DAMP_SEC)
  }

  return {
    start: (midi, force) => {
      if (ctx.state !== 'running') return // or it would sound later, with everything else played until then
      const source = new AudioBufferSourceNode(ctx, { buffer: voice.buffer(keyNote(midi)) })
      const gain = new GainNode(ctx, { gain: LEVEL * force ** 1.5 }) // ears hear loudness on a curve
      source.connect(gain).connect(voice.input)
      source.onended = () => {
        gain.disconnect()
        if (--ringing === 0) onRinging(false)
      }
      if (++ringing === 1) onRinging(true)
      source.start()
      down.set(midi, { source, gain })
    },
    end,
    close: () => {
      cancelIdleCallback(idle)
      document.removeEventListener('click', wake)
      ;[...down.keys()].forEach(end)
      setTimeout(() => void ctx.close(), CLOSE_SEC * 1000)
    },
  }
}
