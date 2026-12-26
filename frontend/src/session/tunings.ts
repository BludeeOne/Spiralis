/** tunings.ts — how a guitar can be tuned. Everything that draws, names or plays a string starts from here */
import { createContext, useContext } from 'react'

export type TuningName = 'standard' | 'half_down' | 'whole_down' | 'drop_d' // the same names as in backend/theory/fingerings.py

export interface Tuning {
  name: TuningName
  label: string
  strings: number[] // each open string as a MIDI note, low E first
  letters: string[]
}

export const TUNINGS: Record<TuningName, Tuning> = {
  standard: { name: 'standard', label: 'Standard', strings: [40, 45, 50, 55, 59, 64], letters: ['E', 'A', 'D', 'G', 'B', 'E'] },
  half_down: { name: 'half_down', label: 'Half step down', strings: [39, 44, 49, 54, 58, 63], letters: ['E♭', 'A♭', 'D♭', 'G♭', 'B♭', 'E♭'] },
  whole_down: { name: 'whole_down', label: 'Whole step down', strings: [38, 43, 48, 53, 57, 62], letters: ['D', 'G', 'C', 'F', 'A', 'D'] },
  drop_d: { name: 'drop_d', label: 'Drop D', strings: [38, 45, 50, 55, 59, 64], letters: ['D', 'A', 'D', 'G', 'B', 'E'] },
}

export const TuningContext = createContext(TUNINGS.standard)

/** The tuning of the page this is on. */
export const useTuning = () => useContext(TuningContext)
