/** PlayButton.tsx — plays the song, or stops it. Green, like the chord that sounds */
import type { SongPlayer } from '../../audio/useSongPlayer'

export function PlayButton({ player: { playing, play, stop } }: { player: SongPlayer }) {
  return (
    <button type="button" className="play-button" onClick={playing ? stop : play}>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d={playing ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} /></svg>
      <span>{playing ? 'Stop' : 'Play'}</span>
    </button>
  )
}
