from theory.scales import SCALE_INTERVALS, get_scale, key_scale, scales_for_chord, scales_for_key


def test_every_seven_note_scale_spans_an_octave():
    for name, steps in SCALE_INTERVALS.items():
        assert sum(steps) == 12, name


def test_major_and_minor():
    assert get_scale(0, "major") == [0, 2, 4, 5, 7, 9, 11]
    assert get_scale(9, "natural_minor") == [9, 11, 0, 2, 4, 5, 7]
    assert get_scale(9, "harmonic_minor") == [9, 11, 0, 2, 4, 5, 8]
    assert get_scale(9, "melodic_minor") == [9, 11, 0, 2, 4, 6, 8]


def test_modes_share_the_parent_major_notes():
    # D dorian, E phrygian, ... B locrian all use the white keys
    for root, mode in [(2, "dorian"), (4, "phrygian"), (5, "lydian"), (7, "mixolydian"), (11, "locrian")]:
        scale = get_scale(root, mode)
        assert scale[0] == root
        assert sorted(scale) == [0, 2, 4, 5, 7, 9, 11], mode


def test_pentatonics():
    assert get_scale(0, "major_pentatonic") == [0, 2, 4, 7, 9]
    assert get_scale(4, "minor_pentatonic") == [4, 7, 9, 11, 2]  # E G A B D


def test_whole_tone():
    assert get_scale(0, "whole_tone") == [0, 2, 4, 6, 8, 10]


def test_root_wraps_mod_12():
    assert get_scale(12, "major") == get_scale(0, "major")


def test_key_scale():
    assert key_scale(7, "major") == get_scale(7, "major")
    assert key_scale(7, "minor") == get_scale(7, "natural_minor")


def test_suggestions_lead_with_the_home_scale():
    assert scales_for_key(0, "major")[0] == "major"
    assert scales_for_key(9, "minor")[0] == "natural_minor"
    assert scales_for_chord(7, "7")[0] == "mixolydian"
    assert "dorian" in scales_for_chord(2, "m7")
    # every suggested name must be buildable
    for suffix in ["", "m", "7", "maj7", "m7", "dim", "m7b5", "6", "m6", "sus4", "aug", "7sus4"]:
        for name in scales_for_chord(0, suffix):
            assert get_scale(0, name)
