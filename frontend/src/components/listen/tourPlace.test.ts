import assert from 'node:assert/strict'
import { test } from 'node:test'

import { around, GAP, placeCard, scrollFor, widen } from './tourPlace.ts'

const card = { width: 440, height: 200 }
const computer = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }

test('goes beside the spot when asked and there is room', () => {
  const sky = { left: 60, top: 90, width: 640, height: 640 }
  assert.deepEqual(placeCard(sky, card, computer, true), { left: 700 + GAP, top: 310, side: 'beside', reach: 100 })
  assert.equal(placeCard(sky, card, { width: 1440, height: 1100 }, false).side, 'below')
  assert.equal(placeCard(sky, card, { width: 1000, height: 1100 }, true).side, 'below')
})

test('stays inside the window, with its thread still pointing at the spot', () => {
  const corner = { left: 1200, top: 200, width: 180, height: 170 }
  assert.deepEqual(placeCard(corner, card, computer, false), { left: 984, top: 370 + GAP, side: 'below', reach: 306 })
})

test('covers some of the spot, without a thread, when there is no room under it', () => {
  const place = placeCard({ left: 0, top: 0, width: 390, height: 434 }, { width: 358, height: 200 }, { ...phone, height: 568 }, true)
  assert.deepEqual([place.top, place.side], [352, null])
})

test('goes over the spot when only that has room', () => {
  assert.deepEqual(placeCard({ left: 600, top: 500, width: 200, height: 166 }, card, { width: 1000, height: 760 }, false), { left: 480, top: 258, side: 'above', reach: 220 })
})

test('the light stops at the sides of the window', () => {
  assert.deepEqual(widen({ left: 250, top: 300, width: 136, height: 100 }, 10, phone), { left: 240, top: 290, width: 150, height: 120 })
})

test('scrolls just enough for the card, and never past the top of the spot', () => {
  const spot = { left: 0, top: 300, width: 200, height: 160 }
  assert.equal(scrollFor(spot, card, computer), 0)
  assert.equal(scrollFor(spot, card, { width: 1000, height: 700 }), 18)
  assert.equal(scrollFor(spot, card, { width: 320, height: 300 }), 284)
  assert.equal(scrollFor({ ...spot, top: -100 }, card, computer), -116)
})

test('one spot can be around several parts', () => {
  assert.deepEqual(around([{ left: 10, top: 5, width: 30, height: 10 }, { left: 0, top: 20, width: 20, height: 20 }]), { left: 0, top: 5, width: 40, height: 35 })
})
