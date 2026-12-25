/** DialPath.tsx — a line through the last chords of the song, star to star */

import type { DialChord } from './dialLayout'
import { starSpot } from './DialName'

interface Props {
  spots: (DialChord | undefined)[] // a chord that isn't on the dial leaves a break
  gap: number // the room left around each star
}

export function DialPath({ spots, gap }: Props) {
  const d = spots.slice(1).map((to, i) => {
    const from = spots[i]
    if (!from || !to) return ''
    const a = starSpot(from), b = starSpot(to)
    const x = b.cx - a.cx, y = b.cy - a.cy, length = Math.hypot(x, y)
    if (length < 2 * gap) return ''
    const [stepX, stepY] = [x / length * gap, y / length * gap]
    return `M${a.cx + stepX} ${a.cy + stepY}L${b.cx - stepX} ${b.cy - stepY}`
  }).join('')

  return <path className="dial-path" d={d} />
}
