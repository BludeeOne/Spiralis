/** guitars.ts — the instruments the Listen page can show, and what each guitar's neck is like */
export type GuitarName = 'acoustic' | 'electric'
export type Instrument = GuitarName | 'piano'

interface Guitar {
  label: string
  frets: number
  maxCapo: number
}

export const GUITARS: Record<GuitarName, Guitar> = {
  acoustic: { label: 'Acoustic', frets: 20, maxCapo: 12 },
  electric: { label: 'Electric', frets: 24, maxCapo: 17 },
}
