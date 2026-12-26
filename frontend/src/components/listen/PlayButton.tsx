/** PlayButton.tsx — plays the song, or stops it. Green, like the chord that sounds */
import type { SongPlayer } from '../../audio/useSongPlayer'

interface Props {
  player: Pick<SongPlayer, 'playing' | 'play' | 'stop'>
  title?: string // the song's name, on a page with more than one
}

export function PlayButton({ player: { playing, play, stop }, title }: Props) {
  const label = playing ? 'Stop' : 'Play'
  return (
    <button type="button" className="play-button" aria-label={title && `${label} ${title}`} onClick={playing ? stop : play}>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d={playing ? 'M1,1h10v10h-10Z' : 'M2,0l10,6 -10,6Z'} /></svg>
      <span>{label}</span>
    </button>
  )
}
