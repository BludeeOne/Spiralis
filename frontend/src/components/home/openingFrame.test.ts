import { test } from 'node:test'
import assert from 'node:assert/strict'
import { END, GROW, openingFrame, PLUCK, SPLIT } from './openingFrame.ts'

const at = (time: number, width = 1440, height = 900) =>
    openingFrame({ time, sincePluck: time - PLUCK, width, height, nameWidth: 500 })

test('starts as one line in the middle, with the name hidden', () => {
    const { left, right, isOpen, nameShown } = at(0.35)

    assert.equal(left, 720)
    assert.equal(right, 720)
    assert.equal(isOpen, false)
    assert.equal(nameShown, 0)
})

test('shows the whole name, centered, before the string splits', () => {
    const { nameLeft, nameShown, isOpen } = at(SPLIT)

    assert.equal(nameLeft, 720 - 250)
    assert.equal(nameShown, 496) // up to the edge of the string
    assert.equal(isOpen, false)
})

test('the small page covers the name, also in a narrow window', () => {
    for (const width of [720, 1024, 1440, 2560]) {
        assert.equal(at(GROW, width).nameShown, 0)
    }
})

test('ends with the page at full size and the frame out of sight', () => {
    const { left, right, top, bottom, pageSize, skyOpen, hazeCleared } = at(END)

    assert.equal(pageSize, 1)
    assert.equal(skyOpen, 1)
    assert.equal(hazeCleared, 1)
    assert.ok(left < -8 && top < -8 && right > 1448 && bottom > 908)
})

test('the string shakes, but the sides of the frame stay straight while the page zooms in', () => {
    assert.ok(Math.abs(at(PLUCK + 0.03).bow) > 5)

    for (let time = GROW; time <= END; time += 0.05) {
        // also when the string was plucked just before, as on a slow connection
        assert.equal(openingFrame({ time, sincePluck: 0.03, width: 1440, height: 900, nameWidth: 500 }).bow, 0)
    }
})
