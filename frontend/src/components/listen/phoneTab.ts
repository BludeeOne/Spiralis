/** phoneTab.ts — which part of the Listen page a phone shows. It stays one page, so the mic and the song carry on. */
export type PhoneTab = 'chart' | 'fretboard' | 'tuner'

/** The tab is in the address (/listen#tuner), so the back button and a reload keep it. */
export const phoneTab = (hash: string): PhoneTab =>
  hash === '#fretboard' ? 'fretboard' : hash === '#tuner' ? 'tuner' : 'chart'
