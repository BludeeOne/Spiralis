"""
keyboard.py — from chords to the keys of a piano.

Every chord gets the same ways to play it, easiest first:
  - the right hand alone, once with each note of the chord at the bottom
  - both hands: the left plays root, fifth and root, an octave wide, and the
    right plays the rest of the chord above it, also an octave wide
Notes are MIDI numbers, where middle C is 60. Fingers go from 1 (thumb) to 5
(little finger) on both hands.
"""
from .chords import CHORD_TYPES

LOWEST_LEFT = 41  #F2: lower than this, a chord's bottom notes get muddy
LOWEST_RIGHT = 55  #G3: keeps the one-hand shapes around middle C

#what the right hand plays over the left, where the usual rule sounds crowded: the 9th goes on top
OVER_THE_LEFT = {"add9": (4, 7, 12, 14)}


def right_fingers(notes: list[int]) -> list[int]:
    """pick fingers for three or four notes, by how far apart they are"""
    gaps = [high - low for low, high in zip(notes, notes[1:])]

    if len(notes) == 3:
        if gaps[1] <= 2:
            return [1, 4, 5]
        return [1, 2, 5] if gaps[0] <= 4 and gaps[1] >= 5 else [1, 3, 5]

    if gaps[0] >= 5 and gaps[1] <= 2 and gaps[2] <= 2:
        return [1, 3, 4, 5]
    return [1, 2, 4, 5] if gaps[1] >= 5 or gaps[2] <= 2 else [1, 2, 3, 5]


def _lowest(root: int, above: int) -> int:
    """the first key at or above a place that plays the root"""
    return above + (root - above) % 12


def _hand(notes: list[int], fingers: list[int]) -> list[dict]:
    return [{"midi": midi, "finger": finger} for midi, finger in zip(notes, fingers)]


def chord_shapes(root: int, suffix: str) -> list[dict]:
    """return the ways to play a chord, from one easy hand to both"""
    intervals = CHORD_TYPES[suffix]
    shapes = []

    base = _lowest(root, LOWEST_RIGHT)
    for turn in range(len(intervals)):
        #the notes that were at the bottom go up an octave
        order = intervals[turn:] + tuple(i + 12 for i in intervals[:turn])
        notes = [base + i for i in order]
        shapes.append({"left": [], "right": _hand(notes, right_fingers(notes))})

    base = _lowest(root, LOWEST_LEFT)
    fifth = next(i for i in intervals if i in (6, 7, 8))
    rest = intervals[1:]
    #a three-note chord gets its root again, so the right hand always has four notes
    over = OVER_THE_LEFT.get(suffix) or rest + ((12,) if len(rest) == 2 else ()) + (rest[0] + 12,)
    notes = [base + 12 + i for i in over]
    shapes.append({
        "left": _hand([base, base + fifth, base + 12], [5, 2, 1]),
        "right": _hand(notes, right_fingers(notes)),
    })

    return shapes
