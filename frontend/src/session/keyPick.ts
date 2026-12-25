/** keyPick.ts — the keys you can pick yourself, by the names the backend gives them */
import type { PitchClass } from '../types'

export interface PickedKey {
  tonic: PitchClass
  mode: 'major' | 'minor'
}

// from C up, so a name's place is its tonic
export const KEY_NAMES: Record<PickedKey['mode'], string[]> = {
  major: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  minor: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
}
