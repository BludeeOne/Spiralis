"""
analyze.py — takes the notes the browser heard and runs them through the pipeline

This file is basically the middle step of the whole process. It takes the
notes found in a short piece of sound and passes them to the music theory
side of the program.

The basic flow is:

    sound (in the browser)
      
    frontend/src/audio/chroma.ts
      
    pitch classes, chroma, bass
      
    theory_bridge
      
    chord, key, scales, suggestions


1. HEARD NOTES

`/api/heard` gets how strong each of the 12 notes is (the chroma), which of
them count, and the lowest one. The sound itself never leaves the browser.
A MIDI keyboard says exactly which notes are down, so it sends no chroma.


2. THEORY BRIDGE

The notes are passed to `theory_bridge`.

This is where the program starts interpreting the notes as music. It uses
them to figure out the most likely chord, key, scales, and other suggestions.


TYPED CHORDS

`/api/chords` takes chords as text instead. They skip step 1 and go through
the same step 2, so typed and heard chords always agree.


PICKED KEY

Both take the key the user picked, if there is one. It is used as it is, even
before the first chord. Without one the key is found from the chords.

"""
from fastapi import APIRouter, HTTPException

from app import theory_bridge
from theory import chords, fingerings, scales
from app.schemas import MAX_SONG_CHORDS, HeardNotes, PickedKey, TypedChords
from theory.styles import STYLES
from theory.typed import read_chords

router = APIRouter(prefix="/api")

BRIDGE = [
    "identify_chord",
    "identify_chord_chroma",
    "estimate_key",
    "roman_numeral",
    "simple_numeral",
    "progression_name",
    "suggest_next",
    "fitting_scales",
    "spell",
    "respell",
]

SHARPS = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B",
]

KEY_CHORDS = 32   # the key follows the latest chords, so a song can change key


def _call(name: str, pending: list[str], *args):
    """Call a theory bridge function and record missing or broken theory functions"""
    fn = getattr(theory_bridge, name, None)

    if fn is None:
        return None

    try:
        return fn(*args)
    except NotImplementedError:
        if name not in pending:
            pending.append(name)
        return None


def _check_style(style: str | None) -> None:
    if style is not None and style not in STYLES:
        raise HTTPException(422, f"Invalid style: {style}")


def _check_length(hist: list[dict]) -> None:
    """a full song refuses more chords, rather than losing its first ones"""
    if len(hist) > MAX_SONG_CHORDS:
        raise HTTPException(422, f"This song is full: it holds {MAX_SONG_CHORDS} chords. Save it, then clear it to start a new one.")


def _key_response(key):
    """Frontend key format. The bridge already spells name and relative"""
    if not key:
        return None
    

    return {"name": key["name"], "relative": key["relative"], "tonic": key["tonic"], "mode": key["mode"]}


def _scale_names(scales):
    """Keep the frontend scales as a list of strings"""
    return [
        scale["name"] if isinstance(scale, dict) else scale
        for scale in scales
    ]


@router.post("/heard")
def heard(body: HeardNotes):
    """name the chord from notes the browser already found in the sound"""
    _check_style(body.style)

    hist = [h.model_dump() for h in body.history]

    pending = [
        name for name in BRIDGE
        if not hasattr(theory_bridge, name)
    ]

    chord = None

    if body.chroma is not None:
        found = _call("identify_chord_chroma", pending, body.chroma, body.bass)
    else:
        found = _call("identify_chord", pending, body.pcs, body.bass)

    if found:
        chord = {
            "name": found["name"],
            "root": found["root"],
            "suffix": found.get("suffix", ""),
            "pcs": found["pcs"],
        }

        last = hist[-1] if hist else None
        same = last is not None and (
            (last.get("root"), last.get("suffix", "")) == (chord["root"], chord["suffix"])
            if "root" in last
            else last["name"] == chord["name"]
        )

        if not same:
            hist = [
                *hist,
                {
                    "name": chord["name"],
                    "pcs": chord["pcs"],
                    "root": chord["root"],
                    "suffix": chord.get("suffix", ""),
                    "guesses": found.get("guesses", []),
                },
            ]
            _check_length(hist)

    return _response(hist, chord, body.pcs, pending, body.style, body.key)


@router.post("/chords")
def typed_chords(body: TypedChords):
    """add typed chords to the history, or put them in a chord's place. Empty text just works the history out again"""
    _check_style(body.style)

    if body.replace is not None and body.replace >= len(body.history):
        raise HTTPException(422, "That chord isn’t in the song anymore.")

    try:
        typed = read_chords(body.text)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e

    hist = [h.model_dump() for h in body.history]
    new = [{k: c[k] for k in ("name", "pcs", "root", "suffix")} for c in typed]
    if body.replace is None:
        hist += new
    elif new:
        hist[body.replace:body.replace + 1] = new
    _check_length(hist)

    # the last chord counts as the one sounding, with its notes from the root up
    chord = dict(hist[-1]) if hist else None
    pcs = sorted(chord["pcs"], key=lambda p: (p - chord["root"]) % 12) if chord else []

    return {
        **_response(hist, chord, pcs, [], body.style, body.key),
        "simplified": [{"typed": c["typed"], "name": c["name"]} for c in typed if c["simplified"]],
    }


def _find_key(hist, pending, picked: PickedKey | None):
    """the key the user picked, or else the one the latest chords point to"""
    if picked:
        return theory_bridge.key_of(picked.tonic, picked.mode)
    if not hist:
        return None

    return _call("estimate_key", pending, [h["pcs"] for h in hist[-KEY_CHORDS:]])


def _response(hist, chord, pcs, pending, style, picked):
    """The theory side of the response: everything that follows from the chords so far"""
    key = _find_key(hist, pending, picked)

    if key:
        respelled = _call("respell", pending, hist, key) or hist

        for old, new in zip(hist, respelled):
            old.update(new)

        if chord:
            current = _call("respell", pending, [chord], key)
            if current:
                chord["name"] = current[0]["name"]

    progression = [
        {
            "name": h["name"],
            "numeral": (
                _call("roman_numeral", pending, h, key)
                if key
                else None
            ),
            "simple": (
                _call("simple_numeral", pending, h, key)
                if key
                else None
            ),
        }
        for h in hist
    ]

    suggestions = (
        _call("suggest_next", pending, chord, key, hist, style) or []
    ) if chord and key else []

    progression_name = _call("progression_name", pending, hist, key) if key else None

    scales = (
        _call("fitting_scales", pending, key) or []
    ) if key else []

    notes = (
        _call("spell", pending, pcs, key, chord)
        if pcs
        else None
    ) or [SHARPS[p] for p in pcs]

    return {
        "notes": notes,
        "pcs": pcs,
        "chord": chord,
        "key": _key_response(key),
        "history": hist,
        "progression": progression,
        "progression_name": progression_name,
        "suggestions": suggestions,
        "scales": _scale_names(scales),
        "pending": pending,
    }

@router.get("/scale")
def scale(root: int, mode: str):
    """return the scale notes for a given root and mode"""
    if mode not in scales.SCALE_INTERVALS and mode not in scales.PENTATONIC:
        raise HTTPException(422, f"Invalid mode: {mode}")
    
    pcs = scales.get_scale(root, mode) #pitch classes
    strings = theory_bridge.scale_positions(root, mode)
    
    return {"root": root, "mode": mode, "pcs": pcs, "strings": strings}


@router.get("/fingerings")
def chord_fingerings(root: int, suffix: str = "", tuning: str = "standard"):
    """return ways to finger a chord. With a capo on, ask for the root moved down by its fret"""
    if suffix not in chords.CHORD_TYPES:
        raise HTTPException(422, f"Invalid chord type: {suffix}")

    if tuning not in fingerings.TUNINGS:
        raise HTTPException(422, f"Invalid tuning: {tuning}")

    return {"root": root % 12, "suffix": suffix, "shapes": theory_bridge.chord_shapes(root, suffix, tuning)}


@router.get("/chord-book")
def chord_book(tuning: str = "standard"):
    """return every chord with its notes and the ways to play it on the guitar and the piano"""
    if tuning not in fingerings.TUNINGS:
        raise HTTPException(422, f"Invalid tuning: {tuning}")

    return {"chords": [
        {
            "root": root, "suffix": suffix, "pcs": sorted(chords.build(root, suffix)),
            "shapes": theory_bridge.chord_shapes(root, suffix, tuning), "keys": theory_bridge.chord_keys(root, suffix),
        }
        for root in range(12) for suffix in chords.CHORD_TYPES
    ]}


@router.get("/keyboards")
def chord_keyboards(root: int, suffix: str = ""):
    """return ways to play a chord on the piano"""
    if suffix not in chords.CHORD_TYPES:
        raise HTTPException(422, f"Invalid chord type: {suffix}")

    return {"root": root % 12, "suffix": suffix, "shapes": theory_bridge.chord_keys(root, suffix)}


@router.get("/progressions")
def style_progressions(style: str, tonic: int, mode: str):
    """return the progressions of a style, as chords in a key"""
    _check_style(style)

    if mode not in ("major", "minor"):
        raise HTTPException(422, f"Invalid mode: {mode}")

    return {"progressions": theory_bridge.style_progressions(style, tonic, mode)}
