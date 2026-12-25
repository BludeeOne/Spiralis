import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSky } from './sky.ts'

test('the same window always gets the same sky', () => {
    assert.deepEqual(createSky(900), createSky(900))
})

test('every star is within reach', () => {
    for (const reach of [1, 90, 1200]) {
        const { dust, stars } = createSky(reach)

        for (const { radius, angle } of [...dust, ...stars]) {
            assert.ok(radius >= 0 && radius <= reach)
            assert.ok(Number.isFinite(angle))
        }
    }
})

test('a huge monitor does not get endless stars', () => {
    const { dust, stars } = createSky(6000)

    assert.ok(dust.length <= 24000)
    assert.ok(stars.length <= 1600)
})
