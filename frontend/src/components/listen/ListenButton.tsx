/** ListenButton.tsx — starts and stops the mic or a MIDI keyboard, and shows what it hears */
interface Props {
  listening: boolean
  byKeys: boolean // to a MIDI keyboard, so there is no sound to measure
  paused: boolean // an example or your song is playing, so nothing you play is added
  level: { db: number; open: boolean }
  bpm: number | null
  onToggle: () => void
}

const WAVES = [8, 14, 20, 12, 18, 10, 15, 7]

export function ListenButton({ listening, byKeys, paused, level, bpm, onToggle }: Props) {
  // -80 to -20 dBFS fills the meter
  const loudness = Math.max(0, Math.min(1, (level.db + 80) / 60))

  return (
    <div className="listen-control">
      <button type="button" className={listening ? 'listen-button on' : 'listen-button'} onClick={onToggle}>
        <svg className="listen-icon" viewBox="0 0 20 20" aria-hidden="true">
          {byKeys ? (
            <>
              <path d="M2 3h16v14H2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M7.3 3v14M12.7 3v14" stroke="currentColor" strokeWidth="1.6" />
              <path d="M5.7 3h3.2v8H5.7ZM11.1 3h3.2v8h-3.2Z" />
            </>
          ) : listening ? <rect x="3" y="3" width="14" height="14" rx="2" /> : (
            <>
              <rect x="7" y="1.5" width="6" height="10.5" rx="3" />
              <path d="M3.5 9.5a6.5 6.5 0 0 0 13 0M10 16v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </svg>
        {/* a phone shows these sound waves while it listens, in place of the words */}
        {listening && (
          <svg className={paused ? 'listen-waves paused' : 'listen-waves'} viewBox="0 0 48 24" aria-hidden="true">
            {WAVES.map((height, i) => (
              <path key={i} d={`M${3 + i * 6} ${12 - height / 2}v${height}`} style={{ transform: `scaleY(${.35 + loudness * .65})`, animationDelay: `${i * -.23}s` }} />
            ))}
          </svg>
        )}
        <span>{listening ? 'Stop listening' : 'Start listening'}</span>
      </button>
      <p className="listen-status" aria-live="polite">
        {listening && (byKeys ? (paused ? 'Paused while it plays' : 'Listening to your keyboard')
          : paused ? 'Mic paused while it plays' : level.open ? 'Hearing sound' : 'Listening')}
        {listening && !byKeys && !paused && (
          // gold once the noise gate opens, so you can tell "mic hears nothing"
          // apart from "mic hears it but no chord matched"
          <span className={level.open ? 'listen-meter open' : 'listen-meter'} aria-hidden="true">
            <i style={{ transform: `scaleX(${loudness})` }} />
          </span>
        )}
        {listening && bpm && <span className="listen-bpm">{Math.round(bpm)} BPM</span>}
      </p>
    </div>
  )
}
