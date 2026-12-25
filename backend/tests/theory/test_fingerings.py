from itertools import combinations

import pytest

from theory.chords import CHORD_TYPES, build
from theory.fingerings import (
    CLEARLY_HIGHER,
    LIGHT_SHAPES,
    MOVABLE_SHAPES,
    OPEN_SHAPES,
    STANDARD_TUNING,
    STRING_HEIGHTS,
    THIRD_IN_BASS,
    TUNINGS,
    chord_shapes,
    neck_positions,
    scale_positions,
)
from theory.scales import get_scale

E_STRING, A_STRING = 0, 1


def test_neck_positions_for_e():
    positions = neck_positions([4], frets=12)
    assert positions[E_STRING] == [0, 12]
    assert positions[A_STRING] == [7]
    assert positions[5] == [0, 12]  # high E


def test_scale_positions_shape():
    rows = scale_positions([0, 2, 4, 5, 7, 9, 11])
    assert [row["string"] for row in rows] == list(range(6))
    assert rows[E_STRING]["frets"] == [0, 1, 3, 5, 7, 8, 10, 12]


@pytest.mark.parametrize("scale_type", ["major_pentatonic", "minor_pentatonic"])
@pytest.mark.parametrize("root", range(12))
def test_pentatonic_dots_never_touch(root, scale_type):
    in_c = scale_positions(get_scale(0, scale_type))

    for row, c_row in zip(scale_positions(get_scale(root, scale_type)), in_c):
        frets = row["frets"]
        assert all(high - low >= 2 for low, high in zip(frets, frets[1:]))

        # every key is the C pattern slid up the neck by the root
        assert {fret % 12 for fret in frets} == {(fret + root) % 12 for fret in c_row["frets"]}


EVERY_CHORD = [(root, suffix) for suffix in CHORD_TYPES for root in range(12)]


in_every_tuning = pytest.mark.parametrize("tuning", TUNINGS)


def frets_of(root, suffix, tuning="standard"):
    return [shape["frets"] for shape in chord_shapes(root, suffix, tuning)]


def every_shape(tuning):
    """each shape of each chord, with the strings it plays"""
    for root, suffix in EVERY_CHORD:
        for shape in chord_shapes(root, suffix, tuning):
            strings = [i for i, f in enumerate(shape["frets"]) if f is not None]
            yield (root, suffix), shape["frets"], shape["fingers"], strings


def test_familiar_chords_start_with_their_open_shape():
    assert frets_of(0, "")[0] == [None, 3, 2, 0, 1, 0]
    assert frets_of(2, "m")[0] == [None, None, 0, 2, 3, 1]
    assert frets_of(4, "m")[0] == [0, 2, 2, 0, 0, 0]
    assert frets_of(0, "7")[0] == [None, 3, 2, 3, 1, 0]


def test_f_goes_up_the_neck():
    assert frets_of(5, "") == [
        [1, 3, 3, 2, 1, 1],
        [None, 0, 3, 2, 1, 1],
        [None, None, None, 5, 6, 5],
        [None, 8, 10, 10, 10, 8],
    ]


def test_every_chord_type_has_shapes():
    assert set(MOVABLE_SHAPES) == set(LIGHT_SHAPES) == set(OPEN_SHAPES) == set(CHORD_TYPES)


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_two_to_four_different_shapes_in_order(root, suffix):
    shapes = frets_of(root, suffix)
    assert 2 <= len(shapes) <= 4
    assert len({tuple(frets) for frets in shapes}) == len(shapes)

    lowest = [min(f for f in frets if f is not None) for frets in shapes[1:]]
    assert lowest == sorted(lowest)


@in_every_tuning
def test_shapes_have_the_right_notes(tuning):
    for (root, suffix), frets, _, strings in every_shape(tuning):
        chord = f"{root}{suffix} {frets}"
        open_strings = [note + turn for note, turn in zip(STANDARD_TUNING, TUNINGS[tuning])]
        notes = {(open_strings[s] + frets[s]) % 12 for s in strings}
        fifth = (root + CHORD_TYPES[suffix][2]) % 12

        assert notes <= build(root, suffix), chord
        #only the fifth can be left out, the other notes give the chord its name
        assert build(root, suffix) - notes <= {fifth}, chord
        #and what is left must not be all of another chord: C6 without its G is Am
        if notes != build(root, suffix):
            assert all(notes != build(*other) for other in EVERY_CHORD), chord

        #the lowest note names the chord, so C with a low E is C/E
        lowest = (open_strings[strings[0]] + frets[strings[0]]) % 12
        if lowest != root and suffix not in ("aug", "dim7"):
            #and it must not be the usual name of another chord, the way Dm7/F is F6.
            #In the two evenly spaced chords every note could be the root
            assert all(notes != build(lowest, other) for other in CHORD_TYPES), chord


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_every_shape_has_its_own_sound(root, suffix):
    heights = []
    for frets in frets_of(root, suffix):
        notes = [height + f for height, f in zip(STRING_HEIGHTS, frets) if f is not None]
        heights.append((notes[0], notes[-1]))

    for (low, high), (other_low, other_high) in combinations(heights, 2):
        assert abs(low - other_low) >= CLEARLY_HIGHER or abs(high - other_high) >= CLEARLY_HIGHER

    if suffix in THIRD_IN_BASS:
        third = min(i for i in CHORD_TYPES[suffix] if i in (3, 4))
        assert (root + third - STANDARD_TUNING[0]) % 12 in {low % 12 for low, _ in heights}


@in_every_tuning
def test_shapes_can_be_strummed_and_reached(tuning):
    for chord, frets, _, strings in every_shape(tuning):
        assert strings == list(range(strings[0], strings[-1] + 1)), (chord, frets)
        pressed = [f for f in frets if f]
        assert max(pressed) - min(pressed) <= 3, (chord, frets)
        assert max(pressed) <= 12, (chord, frets)


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_first_shape_fits_above_the_highest_capo(root, suffix):
    #the electric has 24 frets and a capo up to 17
    assert max(f for f in frets_of(root, suffix)[0] if f is not None) <= 7


@in_every_tuning
def test_a_hand_can_hold_every_shape(tuning):
    for chord, frets, fingers, _ in every_shape(tuning):
        shape = (chord, frets, fingers)
        spots = {}

        for string, (fret, finger) in enumerate(zip(frets, fingers)):
            #a finger on every pressed string, and on no other
            assert bool(fret) == bool(finger), shape
            if finger:
                spots.setdefault(finger, []).append(string)

        for held in spots.values():
            fret = frets[held[0]]
            assert {frets[s] for s in held} == {fret}, shape
            #a barre would press down any lower note between its ends
            assert all(frets[s] >= fret for s in range(held[0], held[-1] + 1)), shape

        #fingers don't cross: the next finger is never closer to the nut
        reach = [frets[spots[finger][0]] for finger in sorted(spots)]
        assert reach == sorted(reach), shape


def test_tuned_down_guitars_keep_the_standard_shapes():
    #an open E shape sounds as Eb a half step down, and as D a whole step down
    assert chord_shapes(3, "", "half_down") == chord_shapes(4, "")
    assert chord_shapes(2, "", "whole_down") == chord_shapes(4, "")


def test_drop_d_matches_a_published_chart():
    #oocities.org/mike_mccracker/chords/dropd.htm, which mutes the low strings of E, F, F# and F#m
    x = None
    chart = {
        (9, ""): [x, 0, 2, 2, 2, 0], (9, "m"): [x, 0, 2, 2, 1, 0], (11, ""): [x, 2, 4, 4, 4, 2],
        (11, "m"): [x, 2, 4, 4, 3, 2], (0, ""): [x, 3, 2, 0, 1, 0], (2, ""): [0, 0, 0, 2, 3, 2],
        (2, "m"): [0, 0, 0, 2, 3, 1], (4, "m"): [2, 2, 2, 0, 0, 0],
        (4, ""): [2, 2, 2, 1, 0, 0], (5, ""): [3, 3, 3, 2, 1, 1],
        (6, ""): [4, 4, 4, 3, 2, 2], (6, "m"): [4, 4, 4, 2, 2, 2],
    }
    for chord, frets in chart.items():
        assert frets_of(*chord, "drop_d")[0] == frets, chord

    #the chart mutes the A string of G
    assert frets_of(7, "", "drop_d")[0] == [5, 2, 0, 0, 0, 3]


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_every_chord_has_a_shape_above_a_high_capo_in_drop_d(root, suffix):
    shapes = frets_of(root, suffix, "drop_d")
    #only Ab6 needs an 8th fret, which the electric doesn't have above its highest capo
    assert min(max(f for f in frets if f is not None) for frets in shapes) <= 8
    assert len({tuple(frets) for frets in shapes}) == len(shapes)
