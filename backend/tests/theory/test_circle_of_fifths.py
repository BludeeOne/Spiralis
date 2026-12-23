from theory.circle_of_fifths import (
    CIRCLE,
    circle_position,
    closely_related_keys,
    key_signature,
    neighbors,
    relative_major,
    relative_minor,
)


def test_circle_order():
    # C G D A E B F# C# Ab Eb Bb F
    assert CIRCLE == [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]
    assert sorted(CIRCLE) == list(range(12))


def test_circle_position():
    assert circle_position(0) == 0
    assert circle_position(7) == 1
    assert circle_position(5) == 11


def test_relatives():
    assert relative_minor(0) == 9  # C -> Am
    assert relative_minor(7) == 4  # G -> Em
    assert relative_major(9) == 0
    for tonic in range(12):
        assert relative_major(relative_minor(tonic)) == tonic


def test_neighbors_are_fourth_and_fifth():
    assert neighbors(0) == (5, 7)


def test_key_signatures():
    assert key_signature(0) == 0
    assert key_signature(7) == 1  # G: one sharp
    assert key_signature(4) == 4  # E: four sharps
    assert key_signature(5) == -1  # F: one flat
    assert key_signature(3) == -3  # Eb: three flats
    assert key_signature(6, flats=True) == -6  # Gb
    assert key_signature(6) == 6  # F# by default


def test_closely_related_keys_of_c():
    assert closely_related_keys(0) == {
        "tonic": 0,
        "dominant": 7,
        "subdominant": 5,
        "relative_minor": 9,
        "dominant_relative_minor": 4,
        "subdominant_relative_minor": 2,
    }
