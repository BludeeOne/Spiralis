/** guitars.ts — the guitars the fretboard can show */
export type GuitarName = 'acoustic' | 'electric'

interface Guitar {
  label: string
  frets: number
  maxCapo: number
}

export const GUITARS: Record<GuitarName, Guitar> = {
  acoustic: { label: 'Acoustic', frets: 20, maxCapo: 12 },
  electric: { label: 'Electric', frets: 24, maxCapo: 17 },
}
