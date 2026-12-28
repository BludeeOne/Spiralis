/**
 * useKeyboard.ts — a real keyboard, plugged in over MIDI. The browser asks once whether the page may use it,
 * and after that it connects by itself. Safari can't do this, on a Mac or an iPhone
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { keyNote } from '../session/keyNotes'
import type { WalkNote } from '../session/scaleWalk'
import { midiKeys } from './midiKeys'
import { keySynth } from './keySynth'
import { struckChord, type Pressed } from './struckChord'

const MIDDLE_C = 60

export type KeyboardState = 'unsupported' | 'off' | 'unplugged' | 'connected'

const handOf = (midi: number) => (midi < MIDDLE_C ? 'left' : 'right')

/** Plays while `active`, and passes on the chords. Connecting fails with a sentence that says why. */
export function useKeyboard(active: boolean, onChord: (notes: Pressed) => void) {
  const [access, setAccess] = useState<MIDIAccess | null>(null)
  const [inputs, setInputs] = useState<MIDIInput[]>([])
  const [down, setDown] = useState<WalkNote[]>([])
  const [ringing, setRinging] = useState(false)
  const supported = 'requestMIDIAccess' in navigator

  const onChordRef = useRef(onChord)
  onChordRef.current = onChord

  const connect = useCallback(async () => {
    try {
      setAccess(await navigator.requestMIDIAccess())
    } catch (err) {
      throw new Error('The browser didn’t allow the keyboard. Allow MIDI in your browser’s site settings, then connect it again.', { cause: err })
    }
  }, [])

  // allowed on an earlier visit
  useEffect(() => {
    if (!supported) return
    let stale = false
    navigator.permissions.query({ name: 'midi' as PermissionName })
      .then(({ state }) => { if (state === 'granted' && !stale) return connect() })
      .catch(() => {}) // the button in the settings still works
    return () => { stale = true }
  }, [supported, connect])

  useEffect(() => {
    if (!access) return
    const look = () => {
      const found = [...access.inputs.values()].filter(({ state }) => state === 'connected')
      // this is also called when a keyboard that was there is opened
      setInputs((now) => (now.length === found.length && now.every((input, i) => input === found[i]) ? now : found))
    }
    look()
    access.addEventListener('statechange', look)
    return () => access.removeEventListener('statechange', look)
  }, [access])

  useEffect(() => {
    if (!active || !inputs.length) return
    let closed = false // its last notes are still fading then
    const synth = keySynth((on) => { if (!closed) setRinging(on) })
    const read = midiKeys()
    const chords = struckChord((notes) => onChordRef.current(notes))
    const listen = ({ data }: MIDIMessageEvent) => {
      const change = data && read(data)
      if (!change) return
      change.end.forEach(synth.end)
      if (change.start) synth.start(change.start.midi, change.start.force)
      chords.hear(change)
      setDown(change.held.map((midi) => keyNote(midi, { hand: handOf(midi) })))
    }
    for (const input of inputs) input.onmidimessage = listen
    return () => {
      for (const input of inputs) input.onmidimessage = null
      closed = true
      chords.stop()
      synth.close()
      setRinging(false)
      setDown([])
    }
  }, [active, inputs])

  const state: KeyboardState = !supported ? 'unsupported' : !access ? 'off' : inputs.length ? 'connected' : 'unplugged'
  return { state, connect, down, ringing }
}
