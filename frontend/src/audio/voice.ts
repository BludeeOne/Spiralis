/** voice.ts — an instrument ready to be played: the sound of each note, and what it goes through on its way out */
import type { WalkNote } from '../session/scaleWalk'
import { pluck } from './pluck'
import { rhodes } from './rhodes'

export interface Voice {
  input: AudioNode
  buffer: (note: WalkNote) => AudioBuffer // made the first time each is played
}

// a little wood: two resonances of a guitar's body and a softer top end
function guitarBody(ctx: AudioContext): AudioNode {
  const body = new BiquadFilterNode(ctx, { type: 'peaking', frequency: 110, Q: 1.2, gain: 4 })
  body
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 215, Q: 1.4, gain: 3 }))
    .connect(new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 4500, gain: -7 }))
    .connect(new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 4 }))
    .connect(ctx.destination)
  return body
}

// a Rhodes sways from one speaker to the other. No compressor: squashed chords sound harsh
function rhodesAmp(ctx: AudioContext): AudioNode {
  const input = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3000, Q: -3 })
  const sway = new StereoPannerNode(ctx)
  const depth = new GainNode(ctx, { gain: 0.22 })
  const wave = new OscillatorNode(ctx, { frequency: 4.6 })
  wave.connect(depth).connect(sway.pan)
  wave.start()
  input
    .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 45, Q: -3 }))
    .connect(sway)
    .connect(new GainNode(ctx, { gain: Math.SQRT2 })) // the panner takes this much off the middle
    .connect(ctx.destination)
  return input
}

export function makeVoice(ctx: AudioContext, piano: boolean): Voice {
  const buffers = new Map<string, AudioBuffer>()
  return {
    input: piano ? rhodesAmp(ctx) : guitarBody(ctx),
    buffer: ({ midi, fret }) => {
      const key = `${midi} ${fret}`
      let buffer = buffers.get(key)
      if (!buffer) {
        const samples = piano ? rhodes(ctx.sampleRate, midi) : pluck(ctx.sampleRate, midi, fret)
        buffer = new AudioBuffer({ length: samples.length, sampleRate: ctx.sampleRate })
        buffer.copyToChannel(samples, 0)
        buffers.set(key, buffer)
      }
      return buffer
    },
  }
}
