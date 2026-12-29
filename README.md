# Spiralis

A music playground for guitarists, songwriters, and anyone curious about how music works.

Play your guitar into a microphone and Spiralis figures out what you're playing. It identifies the notes, chord, and key, then uses that information to show you which scales fit, where the notes are on the fretboard, and where your progression could go next.

The idea behind Spiralis is pretty simple wouldn't it be nice to explore the theory of what your playing without spending hours and hours researching it?

Each source file starts with a header explaining the science or logic behind it. This README covers how everything fits together and how the audio moves through the application. Follow the path, and if you want a more indepth analysis of the file, find it within the repo

![Spiralis home page: the infinite universe of music theory](docs/screenshots/home.jpg)

---

## What it does

| Page | What you get |
|---|---|
| **Home** (`/`) | An animated Circle of Fifths, with major keys in gold, relative minors in blue, and diminished chords in red. The whole visual spins in over a star field. |
| **Listen** (`/listen`) | The main workspace. Play guitar into your mic and see detected chords, keys, Roman-numeral progressions, next-chord suggestions, BPM, a tuner, fitting scales, and a fretboard or a piano showing the current key. |
| **Chord book** (`/chords`) | Every chord, each with all its fingerings to see and hear. It opens on the chords of your song's key, and a chord that fits the key has the same color as on the star chart. The + adds a chord to your song. The shapes follow your song's capo and the left-handed setting, and with the piano picked they are keys instead. On a phone it is in the Library tab. |
| **Your songs** (`/songs`) | The songs saved to your account: each one a constellation of its chords, or a plain list with "Simplify your songs" in the settings. Play one, open it on the Listen page, save it as a MIDI file for music software like GarageBand, rename it or delete it. On a phone it is in the Library tab. |
| **Sign in** (`/login`) | Create an account or sign in. Signing out and changing your password are in the Listen page's settings. The settings show who is signed in. Passwords are bcrypt-hashed, and sessions are handled through an httpOnly cookie. |

![The Listen board mid-session](docs/screenshots/listen.jpg)

### Highlights

- **A tour for someone new.** The first visit to the Listen page starts with a short tour: tap a star, learn what home is, finger the chord, hear the scale, try the simple look, then start playing.
- **Play your own MIDI keyboard.** Connect it once in the Listen page's settings: the keys on screen go down with yours and sound like a Rhodes, pedal included. With the piano on screen, "Start listening" listens to the keyboard in place of the mic: three or more notes pressed together join your song, and a melody adds nothing. It works in Chrome, Edge and Firefox on a computer. Safari can't do it.
- **Strum detection in the browser.** The main chord display only updates on a strong strum. Beside it are its fingering's notes, one for each string. BPM is calculated using the spacing between strong strums.
- **A  music theory engine** (`backend/theory/`). Chord identification uses overtone-aware chroma templates covering 15 chord types across 12 roots. From there, the application estimates keys, calculates Roman numerals, suggests possible next chords, fits scales, and finds fretboard positions.
- **A fretboard that follows the music.** The fretboard displays scale tones across 12 frets, with root notes highlighted in gold. A dropdown lights up the 3rds, 5ths, 7ths, and 9ths. It follows the key it hears, or the one you pick.
- **Stars or shapes.** The Listen page shows the key as a star chart. A setting swaps it for every fingering of the current chord at once.
- **Your song, played back.** Press Play and your chords loop, one bar each, at the speed you pick, which is saved with the song. The star chart, the fingering and the notes lit on the fretboard or piano follow along, and the mic pauses so it doesn't hear the speakers.
- **A piano to play.** Click its keys, a chord's picture or a progression to hear them on a Rhodes electric piano made in the browser. The keys go down in the color of each hand, with the finger to use.


---

## Running Spiralis locally

You'll need **two terminals**, both starting in the `Spiralis` folder: one for the backend and one for the frontend. Both need to stay open while you use the site.

### First time only

You need [Node.js](https://nodejs.org) 22.18 or newer and Python 3.11 or newer (`python3 --version` shows yours). With [Homebrew](https://brew.sh), `brew install python` gets you a new one.

Backend:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Frontend:

```bash
cd frontend
npm install
```

### Every time

**Terminal 1, the backend:**

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
```

**Terminal 2, the frontend:**

```bash
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser. Press Ctrl+C in a terminal to stop that half.

### After a `git pull`

New code can need new packages, so install them before starting. It only takes a moment when nothing changed.

```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
cd ../frontend
npm install
```

If the site was running while you pulled, stop both terminals and start them again.

### If something goes wrong

| What you see | What to do |
|---|---|
| `Cannot find package '...'` from `npm run dev` | Run `npm install` in `frontend/`, then try again. |
| `ModuleNotFoundError` or `command not found: uvicorn` | Run `source venv/bin/activate` in `backend/`. If it still fails, run `pip install -r requirements.txt`. |
| The page opens but listening, chords, or sign in fail | The backend isn't running. Check terminal 1. |
| You forgot your password | In `backend/`, with the venv active, run `python -m app.reset_password` followed by your username. |

The SQLite database (`backend/app/spiralis.db`) is created automatically on the first run and is git-ignored. To use a different database, set `SPIRALIS_DB_URL`.

### On your phone

With the backend running, and the phone on the same Wi-Fi as the computer:

```bash
cd frontend
npm run phone
```

Open the `https://` address it prints next to **Network** in the phone's browser. The browser warns about the certificate because your computer made it itself, so choose to visit the site anyway. The https is what lets the page use the microphone.

This serves a finished build, so run it again after changing code. Anyone on the same Wi-Fi can open the address while it runs. Press Ctrl+C to stop it.

### As an iPhone app

Capacitor wraps the site in an iPhone app, in `frontend/ios/`. Building it takes a Mac with Xcode 27 or newer and Node.js 24 or newer (`node --version` shows yours). It doesn't need the backend: the app carries `backend/theory/` and runs it on the phone, with Python built for web pages ([Pyodide](https://pyodide.org)). Signing in and saving songs don't work in the app yet.

```bash
cd frontend
npm install
npm run ios
```

That builds the site, copies it into the app and opens Xcode. In Xcode, the first time only:

1. Click **App** at the top of the left sidebar, then the **App** target, then **Signing & Capabilities**. Under **Team**, add your Apple account and pick it. The free one is enough.
2. Connect the iPhone with a cable, unlock it and tap **Trust**. On the iPhone, turn on **Settings > Privacy & Security > Developer Mode**, which restarts it.

Then, each time, pick your iPhone at the top of the window and press the play button. The first launch may be refused until you trust yourself on the iPhone, in **Settings > General > VPN & Device Management**. If that gets stuck on verifying, turn Wi-Fi off and let it use cellular.

With a free Apple account the app stops opening after 7 days. Press play in Xcode again to renew it. After changing code, run `npm run ios` again.

### Before opening a PR

From `frontend/`:

```bash
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # unit tests
```

From `backend/`, with the venv active:

```bash
pip install -r requirements-dev.txt   # once
pytest                                # theory, listening and account tests
```

---

## How it works

The basic pipeline is:

**Guitar -> Audio Processing -> Pitch Information -> Music Theory -> Results**

Spiralis takes the sound from your guitar, converts it into numerical data in the browser, and passes that data to the theory engine. The backend figures out what the numbers mean musically and sends the results back to the frontend.

Here's how the pieces connect:

```text
Guitar / microphone
       │
┌───────-───────────────────────────────────────────────────┐
│ FRONTEND: React + TypeScript + Vite (:5173)               │
│                                                           │
│  audio/useMic.ts                                          │
│    ├── getUserMedia(), voice processing OFF               │
│    │   (echo cancellation and noise suppression           │
│    │    interfere with pitch detection)                   │
│    ├── strum detector: fast (10 ms) vs slow (300 ms)      │
│    │   envelope; a +6 dB jump = a strum                   │
│    │     "strum" chunk:  ~450 ms of ringing chord         │
│    │     "listen" chunk: sliding window, live feed        │
│    └── audio/chroma.ts: SIGNAL → NUMBERS                  │
│          window → FFT → peaks → 12 notes + bass           │
│          Still just numbers 0–11. No note names yet.      │
│  audio/pitch.ts: in-browser pitch for the tuner           │
└───────┬───────────────────────────────────────────────────┘
        │ POST /api/heard  (the notes + recent chord history)
┌───────-───────────────────────────────────────────────────┐
│ BACKEND: FastAPI + Uvicorn (:8000)                        │
│                                                           │
│  routes/analyze.py → answers.py: the conductor            │
│                                                           │
│   theory_bridge.py: NUMBERS → MEANING                     │
│        the only door into theory/                         │
│        ├── notes.py              pitch class ↔ spelling   │
│        ├── chords.py             chroma → chord name      │
│        ├── scales.py             modes and scales         │
│        ├── circle_of_fifths.py   keys and neighbors       │
│        ├── progressions.py       key, numerals, next      │
│        ├── fingerings.py         fretboard positions      │
│        └── keyboard.py           piano keys and hands     │
│                                                           │
│  routes/auth.py: accounts (signup, login, logout, me)     │
│  routes/settings.py: the choices an account remembers     │
│  routes/songs.py: an account's saved songs                 │
│  security.py: bcrypt hashing + hashed session tokens      │
│  database/: SQLAlchemy models (users, sessions, songs,    │
│    settings)                                              │
└───────┬───────────────────────────────────────────────────┘
        │ JSON
┌───────-───────────────────────────────────────────────────┐
│ FRONTEND                                                  │
│  pages/Listen.tsx: Key · Chord · Progression · Try next   │
│    Tuner · Timeline + BPM · Scales · Fretboard            │
│  Fretboard asks GET /api/scale for the detected key       │
└───────────────────────────────────────────────────────────┘
```

### API

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/heard` | The notes heard in a piece of sound → chord, key, numerals, suggestions and scales |
| `POST` | `/api/chords` | Typed chords and the chord history in → the same response as `/api/heard` |
| `GET` | `/api/scale?root=&mode=` | Returns scale pitch classes and fret positions across every string |
| `GET` | `/api/chord-book` | Every chord with its notes, fingerings and piano keys |
| `POST` | `/api/auth/signup` · `/login` · `/logout` | Account creation and authentication |
| `GET` | `/api/auth/me` | Check the current session |
| `POST` | `/api/auth/password` | Change password (signs out every other session) |
| `GET` · `PUT` | `/api/settings` | The signed-in user's saved settings: left-handed, the simplified instrument, and stars or shapes |
| `GET` · `POST` | `/api/songs` | List your saved songs, or save a new one |
| `PUT` · `DELETE` | `/api/songs/{id}` | Save over one of your songs, or delete it |
| `GET` | `/health` | Backend health check |

---

## Project layout

```text
backend/
  app/
    main.py              app setup, CORS, routers
    routes/              analyze.py (chords + scales), auth.py (accounts), settings.py, songs.py
    answers.py           every answer about chords and scales, without the web server
    theory_bridge.py     the notes heard → theory engine
    security.py          password hashing, sessions
    reset_password.py    a command that sets a forgotten password
    database/            SQLAlchemy connection + models
  theory/                the theory engine (handwritten)
  tests/
    audio/               recorded test chords (A, C, D, E, G)
    chord_report.py      grades detection against the recordings (hear.ts runs chroma.ts for it)
frontend/ios/            the iPhone app around the site (Capacitor), set up in capacitor.config.json
frontend/src/
  pages/                 Home.tsx, Listen.tsx, ChordBook.tsx, Songs.tsx, login.tsx
  components/
    home/                CircleOfFifths, StarField
    listen/              one file per Listen panel, plus Fretboard, Tuner, Timeline
    book/                a chord and the tabs of the Chord book page
    songs/               a song of the Your songs page, as a constellation or a row
    shared/              NavBar, Settings (used by more than one page)
  audio/                 useMic.ts, chroma.ts (notes in a sound), pitch.ts,
                         midiFile.ts (a song as a MIDI file), useKeyboard.ts (a real keyboard over MIDI),
                         struckChord.ts (tells its chords from a melody)
  session/               useSession.ts (current chord, key, history), scalePick.ts (fretboard scales),
                         intervals.ts (fretboard highlights)
  theory/                the same Python inside the iPhone app, in place of the backend
  api.ts · types.ts · styles.css
docs/                    research notes, project journal, screenshots
```

---

## Testing detection accuracy

I put together a test script at `backend/tests/chord_report.py` to see how well the detection pipeline performs on actual recordings.

It splits each recording in `tests/audio/` into individual strums using the same constants as `useMic.ts`, finds the notes in each strum with the browser's own `chroma.ts`, names the chord with the real `/api/heard` route, and compares the detected chord against the expected result.

Run it with:

```bash
cd backend
source venv/bin/activate
pip install -r requirements-dev.txt   # once
python -m tests.chord_report
```

### Current results

**89% exact chord accuracy** across 133 strong strums. 4 are named wrong, and 10 get no name because they don't sound enough like a chord.

| Chord | Accuracy |
|---|---:|
| C | 95% |
| G | 94% |
| A | 90% |
| E | 85% |
| D | 83% |

Most of the strums with no name are in the first few of a recording, where it hears the guitar being handled. All five recordings are major chords, so 7ths and other richer chords are less certain.

There's still room to improve, especially with certain chord shapes and ringing overtones, but real test recordings is a big help in fine tuning

---

## Accounts and data

Authentication is handled by the FastAPI backend.

- **Passwords are never stored in plaintext.** The database keeps a bcrypt hash with a per-user salt. Passwords over bcrypt's 72-byte limit are rejected instead of being silently truncated.
- **Sessions use random tokens.** Sign-in sets a random token in an httpOnly, SameSite=Lax cookie. The database only stores a SHA-256 hash of that token.
- **Login errors don't reveal registered accounts.** A failed login returns the same message, "Wrong username or password," regardless of whether the username or password was incorrect.
- **Three password guesses.** After three wrong passwords in a row, that account has to wait 15 minutes, even with the right one. A name without an account gets the same answer. Browsers that are already signed in stay signed in, and `python -m app.reset_password` ends the wait.
- **Signup validation:** usernames must be 3–32 characters and use letters, numbers, `_`, `.`, or `-`. Emails must be valid, and passwords must be at least 8 characters.

**Before deploying this publicly:** HTTPS needs to be enabled and the cookie's `secure` flag turned on. Password resets by email and email verification are also still needed.

---

## Future work

There's still plenty I'd like to add. Some of the next ideas are:

- **More theory on the Listen page.** Bring the Circle of Fifths into the live workspace and highlight the current key and chord as they're detected.
- **More fretboard controls.** Add a mode picker (Dorian, Mixolydian, etc.), capo support, and alternate tunings that all share the same source of state.
- **Song mode.** Upload an audio file and display its chords on a beat grid, with four blocks per measure.
- **Typed input.** Enter a progression like `C G Am F` and explore where it can go.
- **Better chord detection.** Improve recognition of E and A shapes, along with more complex jazz voicings like 9ths, 11ths, and 13ths.

---

## Built with

React · TypeScript · Vite · React Router · FastAPI · SQLAlchemy · SQLite · bcrypt