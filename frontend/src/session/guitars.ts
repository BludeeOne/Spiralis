/** guitars.ts — the guitars the fretboard can show */
export type GuitarName = 'acoustic' | 'electric'

interface Guitar {
  label: string
  frets: number
  maxCapo: number
  // the fret where the body starts to show below the neck and above it
  bodyBelow: number
  bodyAbove: number
}

export const GUITARS: Record<GuitarName, Guitar> = {
  acoustic: { label: 'Acoustic', frets: 20, maxCapo: 12, bodyBelow: 14, bodyAbove: 19.5 },
  electric: { label: 'Electric', frets: 24, maxCapo: 17, bodyBelow: 18, bodyAbove: 20 },
}
