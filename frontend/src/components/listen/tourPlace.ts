/** tourPlace.ts — where a card of the tour goes, next to the part of the page it's about */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}

type Size = Pick<Box, 'width' | 'height'>

export interface CardPlace {
  left: number
  top: number
  side: 'beside' | 'below' | 'above' | null // where the card is from the spot. Null when it has to cover some of it
  reach: number // how far along the card's edge its thread to the spot starts
}

export const GAP = 42 // between the spot and the card, for the thread
const EDGE = 16 // kept free along the window's edges
const CORNER = 30 // the thread stays clear of the card's round corners

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high))

/** The smallest box around them all. */
export function around(boxes: Box[]): Box {
  const left = Math.min(...boxes.map((b) => b.left)), top = Math.min(...boxes.map((b) => b.top))
  return {
    left, top,
    width: Math.max(...boxes.map((b) => b.left + b.width)) - left,
    height: Math.max(...boxes.map((b) => b.top + b.height)) - top,
  }
}

/** The spot with some room around it, up to the window's sides: past them it would make the page wider. */
export function widen(spot: Box, by: number, view: Size): Box {
  const left = Math.max(0, spot.left - by), right = Math.min(view.width, spot.left + spot.width + by)
  return { left, top: spot.top - by, width: right - left, height: spot.height + 2 * by }
}

/** Under the spot, or to its right if that's asked for, or over it: the first with room. The card always stays in the window. */
export function placeCard(spot: Box, card: Size, view: Size, beside: boolean): CardPlace {
  const middleX = spot.left + spot.width / 2, middleY = spot.top + spot.height / 2
  const lastLeft = view.width - card.width - EDGE, lastTop = view.height - card.height - EDGE

  const right = spot.left + spot.width + GAP
  if (beside && right <= lastLeft) {
    const top = clamp(middleY - card.height / 2, EDGE, lastTop)
    return { left: right, top, side: 'beside', reach: clamp(middleY - top, CORNER, card.height - CORNER) }
  }

  const left = clamp(middleX - card.width / 2, EDGE, lastLeft)
  const below = spot.top + spot.height + GAP
  const above = spot.top - GAP - card.height
  const reach = clamp(middleX - left, CORNER, card.width - CORNER)
  if (below <= lastTop) return { left, top: below, side: 'below', reach }
  if (above >= EDGE) return { left, top: above, side: 'above', reach }
  return { left, top: Math.max(EDGE, lastTop), side: null, reach }
}

/** How far to scroll so that the card has room under the spot, without losing the spot's top. */
export const scrollFor = (spot: Box, card: Size, view: Size) =>
  spot.top < EDGE ? spot.top - EDGE : Math.min(spot.top - EDGE, Math.max(0, spot.top + spot.height + GAP + card.height + EDGE - view.height))
