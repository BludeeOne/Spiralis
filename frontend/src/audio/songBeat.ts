/** songBeat.ts — where a looping song is, and how fast it goes. Every chord lasts one bar */

export const START_BPM = 90
export const MIN_BPM = 40
export const MAX_BPM = 200
const BPM_STEP = 5

export interface Beat {
  chord: number // its place in the song
  beat: number // 0 to 3
}

// how hard each beat of a bar is played, 0 is not at all: a hand strums on, keys are left to ring
const GUITAR = [1, 0.7, 0.85, 0.7]
const PIANO = [1, 0, 0.7, 0]

export const beatLevel = (beat: number, piano: boolean) => (piano ? PIANO : GUITAR)[beat]

/** The song can get longer or shorter while it plays. */
export function nextBeat({ chord, beat }: Beat, chords: number): Beat {
  if (beat + 1 < GUITAR.length) return { chord: chord % chords, beat: beat + 1 }
  return { chord: (chord + 1) % chords, beat: 0 }
}

/** One step faster or slower, on to a round number. */
export function stepBpm(bpm: number, way: 1 | -1): number {
  const next = way > 0 ? Math.floor(bpm / BPM_STEP) + 1 : Math.ceil(bpm / BPM_STEP) - 1
  return Math.max(MIN_BPM, Math.min(MAX_BPM, next * BPM_STEP))
}
