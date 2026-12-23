import pytest

from theory.chords import build
from theory.fingerings import chord_voicings, neck_positions, scale_positions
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


def test_open_c_shape_is_suggested():
    shapes = [v["frets"] for v in chord_voicings(build(0, ""), root=0)]
    assert [None, 3, 2, 0, 1, 0] in shapes


def test_open_e_minor_is_top_choice():
    best = chord_voicings(build(4, "m"), root=4)[0]
    assert best["frets"] == [0, 2, 2, 0, 0, 0]


def test_voicings_contain_every_chord_tone_and_fit_the_hand():
    tones = build(7, "7")
    for voicing in chord_voicings(tones, root=7):
        played = [(s, f) for s, f in enumerate(voicing["frets"]) if f is not None]
        notes = {([4, 9, 2, 7, 11, 4][s] + f) % 12 for s, f in played}
        assert tones <= notes
        fretted = [f for _, f in played if f > 0]
        if fretted:
            assert max(fretted) - min(fretted) <= 4


def test_at_most_five_voicings():
    assert len(chord_voicings(build(0, ""), root=0)) <= 5
