/** guitars.ts — the guitars the fretboard can show */
export type GuitarName = 'acoustic' | 'electric'

export const GUITARS: Record<GuitarName, { label: string; frets: number; maxCapo: number }> = {
  acoustic: { label: 'Acoustic', frets: 20, maxCapo: 12 },
  electric: { label: 'Electric', frets: 24, maxCapo: 17 },
}
