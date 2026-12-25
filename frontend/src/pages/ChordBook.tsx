/** ChordBook.tsx — every chord and the ways to finger it, on one long page. It follows the capo and the guitar of your song */
import { useCallback, useEffect, useMemo, useState } from 'react'

import { getChordBook } from '../api'
import { useScaleExample } from '../audio/useScaleExample'
import { BookChord } from '../components/book/BookChord'
import { BookTabs, chapterId } from '../components/book/BookTabs'
import { LibrarySwitch } from '../components/shared/LibrarySwitch'
import { PhoneTabs } from '../components/shared/PhoneTabs'
import { Settings } from '../components/shared/Settings'
import { chapters } from '../session/chordBook'
import { GUITARS } from '../session/guitars'
import { readDraft } from '../session/songDraft'
import { useSettings } from '../session/useSettings'
import type { BookEntry } from '../types'
import './listen.css'
import './listen-phone.css'
import './chord-book.css'

export default function ChordBook() {
  const [entries, setEntries] = useState<BookEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const report = useCallback((err: unknown) => {
    setError(err instanceof TypeError || !(err instanceof Error) ? 'Can’t reach the backend. Check that it is running, then try again.' : err.message)
  }, [])
  const [settings, changeSetting] = useSettings(report)

  const [draft] = useState(readDraft)
  const guitar = !draft || draft.guitar === 'piano' ? 'acoustic' : draft.guitar
  const { frets, maxCapo } = GUITARS[guitar]
  const capo = draft && draft.guitar !== 'piano' ? Math.min(draft.capo, maxCapo) : 0
  const book = useMemo(() => entries.length ? chapters(entries, capo, frets) : [], [entries, capo, frets])
  const { strum } = useScaleExample(guitar)

  useEffect(() => {
    let stale = false
    getChordBook().then((found) => { if (!stale) setEntries(found) }, (err) => { if (!stale) report(err) })
    return () => { stale = true }
  }, [report])

  // a link to a chapter arrives before the chapter does
  useEffect(() => {
    if (book.length && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [book])

  return (
    <main className="listen book-page">
      <section className="theory-space">
        <div className="listen-inner">
          <div className="listen-tools"><Settings settings={settings} onChange={changeSetting} onError={report} /></div>
          <LibrarySwitch />
          <header className="book-header">
            <h1>Chord book</h1>
            {capo > 0 && <p>Capo {capo}</p>}
          </header>

          {error && <p className="alert" role="alert">{error}</p>}
          {book.length > 0 && (
            <div className="book">
              <div className="book-paper">
                {book.map(({ note, also, chords }, i) => (
                  <section key={note} id={chapterId(i)} data-chapter={i} className="book-chapter" aria-labelledby={`${chapterId(i)}-title`}>
                    <h2 id={`${chapterId(i)}-title`}>{note}{also && <small> or {also}</small>}</h2>
                    <ul>
                      {chords.map((chord) => <BookChord key={chord.name} chord={chord} capo={capo} leftHanded={settings.left_handed} onHear={strum} />)}
                    </ul>
                  </section>
                ))}
              </div>
              <BookTabs chapters={book} />
            </div>
          )}
        </div>
      </section>
      <PhoneTabs current="library" shapes={settings.chord_shapes} />
    </main>
  )
}
