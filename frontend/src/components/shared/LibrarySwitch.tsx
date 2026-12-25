/** LibrarySwitch.tsx — turns between the pages of the library on a phone. A computer has them in its header */
import { NavLink } from 'react-router-dom'

export function LibrarySwitch() {
  return (
    <nav className="library-switch" aria-label="Library">
      <NavLink to="/chords">Chord book</NavLink>
      <NavLink to="/songs">Your songs</NavLink>
    </nav>
  )
}
