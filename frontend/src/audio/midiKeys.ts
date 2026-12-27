/** midiKeys.ts — reads what a MIDI keyboard sends: which keys are down, and which notes start and end */

const LOWEST = 21 // the 88 keys of a piano
const HIGHEST = 108
const DRUMS = 9 // the channel drum pads play on

const UP = 0x8
const DOWN = 0x9
const CONTROL = 0xb
const PEDAL = 64
const PEDAL_DOWN = 64 // of 127
const ALL_QUIET = 120
const ALL_UP = 123

export interface KeyChange {
  start: { midi: number; force: number } | null // force is 0 to 1
  end: number[] // notes to stop, before the new one starts
  held: number[] // the keys under your fingers now
}

/** Give it every message in turn. It answers null when nothing changes. */
export function midiKeys(): (message: ArrayLike<number>) => KeyChange | null {
  const held = new Set<number>()
  const ringing = new Set<number>() // let go, but the pedal keeps them sounding
  let pedal = false

  const change = (start: KeyChange['start'], end: number[]): KeyChange => ({ start, end, held: [...held] })

  const liftPedal = () => {
    const end = [...ringing]
    ringing.clear()
    pedal = false
    return end
  }

  return ({ 0: status, 1: midi, 2: value }) => {
    if (status >= 0xf0 || (status & 15) === DRUMS) return null
    const kind = status >> 4

    if (kind === CONTROL && midi === PEDAL) {
      if (value < PEDAL_DOWN) return change(null, liftPedal())
      pedal = true
      return null
    }
    if (kind === CONTROL && (midi === ALL_QUIET || midi === ALL_UP)) {
      const end = [...liftPedal(), ...held]
      held.clear()
      return change(null, end)
    }

    if ((kind !== DOWN && kind !== UP) || midi < LOWEST || midi > HIGHEST) return null

    // many keyboards send a key coming up as one going down without any force
    if (kind === DOWN && value > 0) {
      const end = held.has(midi) || ringing.has(midi) ? [midi] : []
      ringing.delete(midi)
      held.add(midi)
      return change({ midi, force: value / 127 }, end)
    }
    if (!held.delete(midi)) return null
    if (pedal) ringing.add(midi)
    return change(null, pedal ? [] : [midi])
  }
}
