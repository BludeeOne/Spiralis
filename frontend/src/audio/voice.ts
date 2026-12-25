/** voice.ts — an instrument ready to be played: the sound of each note, and what it goes through on its way out */
import type { WalkNote } from '../session/scaleWalk'
import { ACOUSTIC, ELECTRIC, pluck } from './pluck'
import { rhodes } from './rhodes'

export type VoiceName = 'acoustic' | 'electric' | 'overdrive' | 'piano'

export interface Voice {
  input: AudioNode
  eachString?: () => { input: AudioNode; output: AudioNode } // what every string goes through on its own, before the input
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

/** One after another, from the first to the last. */
function chain(...nodes: [AudioNode, ...AudioNode[]]): AudioNode {
  nodes.reduce((from, to) => from.connect(to))
  return nodes[0]
}

// A tube that is pushed: loud waves get flattened, a little more on one side than the other.
function tube(ctx: AudioContext, push: number, lean: number): AudioNode {
  const curve = new Float32Array(4097)
  const middle = (curve.length - 1) / 2
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(push * (i / middle - 1) + lean) - Math.tanh(lean)
  return new WaveShaperNode(ctx, { curve, oversample: '4x' })
}

// the leaning tube moves the whole wave off the middle; this puts it back
const recentre = (ctx: AudioContext) => new BiquadFilterNode(ctx, { type: 'highpass', frequency: 30, Q: 0.7 })

// the amp's speaker takes off most of what is above 4500 Hz, where overdrive fizzes
function speaker(ctx: AudioContext): AudioNode[] {
  return [
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 85, Q: 0.7 }),
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 130, Q: 1, gain: 3 }),
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 420, Q: 0.9, gain: -3 }),
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 2300, Q: 1, gain: 4 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4300, Q: 0.7 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4800, Q: 0.7 }),
  ]
}

/** The way out, with a little of the sound bouncing around a room. */
function room(ctx: AudioContext, { volume, seconds, wet, top }: { volume: number; seconds: number; wet: number; top: number }): AudioNode {
  const length = Math.round(ctx.sampleRate * seconds)
  const echoes = new AudioBuffer({ length, sampleRate: ctx.sampleRate, numberOfChannels: 2 })
  const rise = ctx.sampleRate / 120
  for (const side of [0, 1]) {
    const samples = echoes.getChannelData(side)
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * 10 ** (-3 * i / length) * Math.min(1, i / rise)
  }
  const input = new GainNode(ctx, { gain: volume })
  input.connect(ctx.destination)
  chain(
    input,
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 250, Q: 0.7 }),
    new ConvolverNode(ctx, { buffer: echoes }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: top, Q: 0.7 }),
    new GainNode(ctx, { gain: wet }),
    ctx.destination,
  )
  return input
}

// the volumes make both amps as loud as the acoustic
function cleanAmp(ctx: AudioContext): AudioNode {
  return chain(
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 3000, Q: 1, gain: 3 }),
    tube(ctx, 0.9, 0.1),
    ...speaker(ctx),
    room(ctx, { volume: 1.36, seconds: 1.3, wet: 0.22, top: 3200 }),
  )
}

function overdrivenAmp(ctx: AudioContext): AudioNode {
  return chain(
    new GainNode(ctx, { gain: 0.55 }),
    tube(ctx, 1, 0.2),
    recentre(ctx),
    ...speaker(ctx),
    room(ctx, { volume: 0.33, seconds: 1, wet: 0.1, top: 2600 }),
  )
}

// Strings overdriven together make notes of their own, and that turns to mud. So each gets its own pedal.
function overdrive(ctx: AudioContext): { input: AudioNode; output: AudioNode } {
  const output = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3400, Q: 0.7 })
  const input = chain(
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 180, Q: 0.7 }),
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 750, Q: 0.6, gain: 5 }),
    new GainNode(ctx, { gain: 6 }),
    tube(ctx, 3, 0.15),
    recentre(ctx),
    output,
  )
  return { input, output }
}

const AMPS: Record<VoiceName, (ctx: AudioContext) => AudioNode> = {
  acoustic: guitarBody,
  electric: cleanAmp,
  overdrive: overdrivenAmp,
  piano: rhodesAmp,
}

export function makeVoice(ctx: AudioContext, name: VoiceName): Voice {
  const buffers = new Map<string, AudioBuffer>()
  const strings = name === 'acoustic' ? ACOUSTIC : ELECTRIC
  return {
    input: AMPS[name](ctx),
    eachString: name === 'overdrive' ? () => overdrive(ctx) : undefined,
    buffer: ({ midi, fret }) => {
      const key = `${midi} ${fret}`
      let buffer = buffers.get(key)
      if (!buffer) {
        const samples = name === 'piano' ? rhodes(ctx.sampleRate, midi) : pluck(ctx.sampleRate, midi, fret, strings)
        buffer = new AudioBuffer({ length: samples.length, sampleRate: ctx.sampleRate })
        buffer.copyToChannel(samples, 0)
        buffers.set(key, buffer)
      }
      return buffer
    },
  }
}
