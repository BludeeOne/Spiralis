"""
styles.py — next chords that fit a style, such as pop or punk

LOOPS
  Much of what makes a song sound like its style is the short run of chords it
  repeats. The same G leads home to C in a happy song (I IV V) and to Am in an
  emotional one (vi IV I V).

MATCHING
  A song's last chords are looked up in every loop of the style, and the chord
  after them is the suggestion. The more chords in a row match, the higher it
  goes. A loop repeats, so its last chord leads back to its first.

MAJOR AND MINOR
  A minor and C major share their notes, and a song in one is easily read as the
  other. So a key is given the loops of its relative key too.

In this file
  - the loops of each style: add or change one here
  - the chords of a loop, or of all of a style's loops, in a key
  - suggested next chords in a style
"""
from .chords import is_minorish
from .circle_of_fifths import relative_major, relative_minor
from .progressions import ROMAN, diatonic_chord, roman_numeral

MAX_SUGGESTIONS = 3

#loops with borrowed chords (IV iv I) stay out until detect_key can hold the key through them
STYLES = {
    "pop": {
        "major": ["I V vi IV", "I vi IV V", "I IV vi V"],
        "minor": ["i VII VI VII"],
    },
    "punk": {
        "major": ["I IV V", "I V IV", "I V vi IV"],
        "minor": ["i VI VII"],
    },
    "happy": {
        "major": ["I IV V", "I IV I V", "I ii IV V", "I vi ii V"],
        "minor": [],
    },
    "emotional": {
        "major": ["I V vi iii IV"],
        "minor": ["i VI III VII", "i iv VI V", "i VII VI V"],
    },
}


def loop_chords(loop: str, tonic: int, mode: str) -> list[tuple[int, str]]:
    """The chords of a loop such as "I V vi IV" in a key."""
    return [diatonic_chord(ROMAN.index(numeral.upper()), tonic, mode) for numeral in loop.split()]


def style_loops(style: str, tonic: int, mode: str) -> list[list[tuple[int, str]]]:
    """Every loop of a style as chords, in a key and its relative"""
    homes = {
        "major": tonic if mode == "major" else relative_major(tonic),
        "minor": tonic if mode == "minor" else relative_minor(tonic),
    }

    return [
        loop_chords(loop, homes[loop_mode], loop_mode)
        for loop_mode, loops in STYLES[style].items()
        for loop in loops
    ]


def _plain(chords: list[tuple[int, str]]) -> list[tuple[int, bool]]:
    """Root and minor or not, so a G7 counts as the V it is."""
    return [(root % 12, is_minorish(suffix)) for root, suffix in chords]


def _matching(song: list, loop: list, end: int) -> int:
    """How many of the song's last chords match the loop up to position `end`"""
    count = 0

    while count < min(len(song), len(loop)) and song[-1 - count] == loop[(end - count) % len(loop)]:
        count += 1

    return count


def suggest_in_style(
    song: list[tuple[int, str]], style: str, tonic: int, mode: str
) -> list[tuple[int, str, str]]:
    """Return the next chords for a song in a style, or none if its last chord isn't in the style"""
    played = _plain(song)
    played = [chord for i, chord in enumerate(played) if i == 0 or chord != played[i - 1]]
    found = []

    for chords in style_loops(style, tonic, mode):
        for i in range(len(chords)):
            length = _matching(played, _plain(chords), i)

            if length:
                found.append((length, chords[(i + 1) % len(chords)]))

    #a stable sort: equal matches keep the order of the list above
    found.sort(key=lambda match: match[0], reverse=True)
    best = list(dict.fromkeys(chord for _length, chord in found))[:MAX_SUGGESTIONS]

    return [(root, suffix, roman_numeral(root, suffix, tonic, mode)) for root, suffix in best]
