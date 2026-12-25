import pytest

from theory.chords import CHORD_TYPES, build
from theory.keyboard import chord_shapes

EVERY_CHORD = [(root, suffix) for suffix in CHORD_TYPES for root in range(12)]


def keys(hand):
    return [(note["midi"], note["finger"]) for note in hand]


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_every_shape_is_the_whole_chord(root, suffix):
    for shape in chord_shapes(root, suffix):
        notes = [note["midi"] for note in shape["left"] + shape["right"]]
        assert {midi % 12 for midi in notes} == build(root, suffix)
        assert notes == sorted(set(notes))  # low to high, no key twice


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_every_shape_fits_two_hands(root, suffix):
    for shape in chord_shapes(root, suffix):
        for hand, order in ((shape["left"], -1), (shape["right"], 1)):
            if not hand:
                continue
            fingers = [note["finger"] for note in hand]
            assert hand[-1]["midi"] - hand[0]["midi"] <= 12
            assert fingers == sorted(set(fingers))[::order]


@pytest.mark.parametrize("root, suffix", EVERY_CHORD)
def test_the_ways_to_play_it(root, suffix):
    *one_hand, both = chord_shapes(root, suffix)

    # each note of the chord gets a turn at the bottom
    assert not any(shape["left"] for shape in one_hand)
    assert {shape["right"][0]["midi"] % 12 for shape in one_hand} == build(root, suffix)

    assert both["left"][0]["midi"] % 12 == root
    assert len(both["left"]) == 3 and len(both["right"]) == 4


def test_c_major():
    root_down, first, second, both = chord_shapes(0, "")
    assert keys(root_down["right"]) == [(60, 1), (64, 3), (67, 5)]
    assert keys(first["right"]) == [(64, 1), (67, 2), (72, 5)]
    assert keys(second["right"]) == [(67, 1), (72, 3), (76, 5)]
    assert keys(both["left"]) == [(48, 5), (55, 2), (60, 1)]
    assert keys(both["right"]) == [(64, 1), (67, 2), (72, 4), (76, 5)]


def test_g7_with_both_hands():
    both = chord_shapes(7, "7")[-1]
    assert keys(both["left"]) == [(43, 5), (50, 2), (55, 1)]
    assert keys(both["right"]) == [(59, 1), (62, 2), (65, 3), (71, 5)]
