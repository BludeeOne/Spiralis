/** keyName.ts — reads a key back from its name, for a saved song */
import type { KeyInfo } from '../types'

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "Bb minor" as a key, or null. */
export function readKeyName(name: string | null): KeyInfo | null {
  const [, letter, accidental, mode] = name?.match(/^([A-G])([#b]?) (major|minor)$/) ?? []
  if (!name || !letter) return null
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  return { name, relative: null, tonic: (LETTERS[letter] + shift + 12) % 12, mode }
}
