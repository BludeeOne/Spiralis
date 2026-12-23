"""
typed.py — reading chords someone typed, like "C G Am F"

People write the same chord many ways (Am, Amin, A minor), so every spelling
maps to one of the suffixes in chords.CHORD_TYPES. Case matters after the root:
CM7 is major, Cm7 is minor.

A chord the engine has no template for is read as the nearest one it has
(D/F# as D, C9 as C7). A word that can't be read at all raises ValueError with
a message written for the person typing.
"""
import re

from .chords import build
from .notes import pitch_of

SPELLINGS = {
    "": ["", "M", "maj", "major"],
    "m": ["m", "mi", "min", "minor"],
    "dim": ["dim", "°", "o"],
    "aug": ["aug", "+"],
    "sus2": ["sus2"],
    "sus4": ["sus4", "sus"],
    "6": ["6", "M6", "maj6"],
    "m6": ["m6", "min6"],
    "7": ["7", "dom7"],
    "maj7": ["maj7", "M7", "major7", "Δ", "Δ7"],
    "m7": ["m7", "min7", "minor7"],
    "m7b5": ["m7b5", "min7b5", "ø", "ø7"],
    "dim7": ["dim7", "°7", "o7"],
    "7sus4": ["7sus4", "7sus"],
    "add9": ["add9", "add2"],
}

#bigger chords, read as the 7th chord they are built on
NEAREST = {
    "7": ["9", "11", "13", "7b9", "7#9"],
    "maj7": ["maj9", "M9"],
    "m7": ["m9", "min9", "m11"],
}

SUFFIXES = {word: suffix for suffix, words in SPELLINGS.items() for word in words}
SIMPLER = {word: suffix for suffix, words in NEAREST.items() for word in words}

CHORD = re.compile(r"([A-Ga-g][#b]?)([^/]*)(/[A-Ga-g][#b]?)?")
SEPARATORS = re.compile(r"[\s,;.|>→–—-]+")
SPACED_QUALITY = re.compile(r"\b([A-G][#b]?)\s+(major|minor|maj|min)\b", re.IGNORECASE)
RUN_TOGETHER = re.compile(r"[A-G][#b]?(?:maj7|m7|m|7)?")


def read_chords(text: str) -> list[dict]:
    """read every chord in the text, in order"""
    text = text.replace("♯", "#").replace("♭", "b")
    text = SPACED_QUALITY.sub(r"\1\2", text)

    return [read_chord(word) for word in SEPARATORS.split(text) if word]


def read_chord(word: str) -> dict:
    """read one chord. `simplified` is true when it became the nearest known chord"""
    match = CHORD.fullmatch(word)

    if not match:
        raise ValueError(_problem(word))

    root_name, quality, bass = match.groups()
    root_name = root_name[0].upper() + root_name[1:]
    quality = quality.replace("(", "").replace(")", "")
    suffix = SUFFIXES.get(quality, SIMPLER.get(quality))

    #Cmin and CMIN are the same, but only once M and m have had their say
    if suffix is None:
        suffix = SUFFIXES.get(quality.lower())

    if suffix is None:
        raise ValueError(_problem(word))

    root = pitch_of(root_name)
    return {
        "root": root,
        "suffix": suffix,
        "name": root_name + suffix,
        "pcs": sorted(build(root, suffix)),
        "typed": word,
        "simplified": quality in SIMPLER or bass is not None,
    }


def _problem(word: str) -> str:
    """say what is wrong with a word that is not a chord, and what to try"""
    root = re.match(r"[A-Ga-g][#b]?", word)

    if not root:
        return f"Can’t read “{word}”. Chords start with a letter from A to G, like C or Am."

    chords = RUN_TOGETHER.findall(word)

    if len(chords) > 1 and "".join(chords) == word:
        return f"Put a space between chords: {' '.join(chords)}"

    name = root[0][0].upper() + root[0][1:]

    if word[root.end():] == "5":
        return (
            f"{name}5 is a power chord. It has no major or minor in it, "
            f"so Spiralis can’t place it yet. Try {name} or {name}m."
        )

    return f"Can’t read “{word}”. Try the plain chord, {name} or {name}m."
