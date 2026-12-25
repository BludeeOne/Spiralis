/** BookTabs.tsx — the tabs cut into the book's edge, one for each note. The one you are reading sticks out */
import { useEffect, useState } from 'react'

import type { Chapter } from '../../session/chordBook'

/** In the address without the note itself, because C# would need a second #. */
export const chapterId = (at: number) => `note-${at}`

export function BookTabs({ chapters }: { chapters: Chapter[] }) {
  const [reading, setReading] = useState(0)

  useEffect(() => {
    // the chapter that crosses a line a third of the way down the window
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find(({ isIntersecting }) => isIntersecting)
      if (entry) setReading(Number((entry.target as HTMLElement).dataset.chapter))
    }, { rootMargin: '-33% 0px -67% 0px' })
    document.querySelectorAll('[data-chapter]').forEach((chapter) => observer.observe(chapter))
    return () => observer.disconnect()
  }, [])

  return (
    <nav className="book-tabs" aria-label="Notes">
      {chapters.map(({ note }, i) => (
        <a key={note} href={`#${chapterId(i)}`} aria-current={i === reading ? 'location' : undefined}>{note}</a>
      ))}
    </nav>
  )
}
