/** scalePick.ts — the scales the fretboard and the piano can show, and their names in /api/scale */

export type ScalePick =
  | 'none' // the open piano, with every key in play
  | 'pentatonic' | 'full' | 'harmonic_minor'
  | 'ionian' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'aeolian' | 'locrian'

const MODES: [ScalePick, string][] = [
  ['ionian', 'Ionian (major)'],
  ['dorian', 'Dorian'],
  ['phrygian', 'Phrygian'],
  ['lydian', 'Lydian'],
  ['mixolydian', 'Mixolydian'],
  ['aeolian', 'Aeolian (natural minor)'],
  ['locrian', 'Locrian'],
]

// only in minor keys
const HARMONIC: [ScalePick, string] = ['harmonic_minor', 'Harmonic minor']

// the mode that is the same scale as the key itself
const homeMode = (keyMode: string): ScalePick => (keyMode === 'minor' ? 'aeolian' : 'ionian')

/** dropdown choices: the key's own mode is already there as the full scale */
export function scaleOptions(keyMode: string): [ScalePick, string][] {
  const home = homeMode(keyMode)
  return [
    ['pentatonic', 'Pentatonic'],
    ['full', `Full scale (${home === 'aeolian' ? 'Aeolian' : 'Ionian'})`],
    ...(keyMode === 'minor' ? [HARMONIC] : []),
    ...MODES.filter(([mode]) => mode !== home),
  ]
}

/** the option to show as picked: Aeolian is the full scale once the key turns minor, and so is harmonic minor once it turns major */
export const shownPick = (pick: ScalePick, keyMode: string): ScalePick =>
  pick === homeMode(keyMode) || (pick === 'harmonic_minor' && keyMode !== 'minor') ? 'full' : pick

/** the scale's name in /api/scale. With none picked it's the key's own, which highlights are counted in */
export function scaleName(pick: ScalePick, keyMode: string): string {
  if (pick === 'pentatonic') return keyMode === 'minor' ? 'minor_pentatonic' : 'major_pentatonic'
  const shown = shownPick(pick, keyMode)
  return shown === 'full' || shown === 'none' ? homeMode(keyMode) : shown
}
