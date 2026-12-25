/** openingFrame.ts — where everything in the home page's opening is at a given moment */

// Seconds from the start.
export const SLIDE = 0.4 // the string starts to slide
export const PLUCK = 1 // it arrives, and shakes
export const SPLIT = 1.7 // it splits into a frame with the small page inside
export const GROW = 2.35 // the page comes closer
const FULL = 3.65 // the page fills the window
export const END = 4.6 // the haze has cleared

const STRING_LENGTH = 96
const HALF_STRING = 4 // half its thickness
const SMALL_PAGE = 0.37 // size of the page when the frame first opens

const progress = (time: number, from: number, to: number) => Math.min(1, Math.max(0, (time - from) / (to - from)))
const easeOut = (x: number) => 1 - (1 - x) ** 3
const easeInOut = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2)
const between = (from: number, to: number, share: number) => from + (to - from) * share

// A plucked string swings back and forth less and less.
const swing = (since: number, size: number, speed: number) =>
    since < 0 ? 0 : size * Math.exp(-since * 4) * Math.sin(since * speed)

type Moment = {
    time: number
    sincePluck: number // seconds, below 0 before the first pluck
    width: number // of the window
    height: number
    nameWidth: number // with the space between the name and the string
}

export const openingFrame = ({ time, sincePluck, width, height, nameWidth }: Moment) => {
    const middle = width / 2
    const slide = easeInOut(progress(time, SLIDE, PLUCK + 0.1))
    const split = easeInOut(progress(time, SPLIT, SPLIT + 0.5))
    const grow = easeInOut(progress(time, GROW, FULL))

    // The string slides right as the name slides left, out from behind it.
    const nameLeft = middle - slide * nameWidth / 2
    const string = middle + slide * nameWidth / 2

    // Then the string's two halves become the sides of the frame. The left one crosses the name,
    // so the small page has to be wide enough to cover it.
    const pageSize = between(Math.max(SMALL_PAGE, Math.min(1, (nameWidth + 24) / width)), 1, grow)
    const outside = 14 * grow // takes the frame off the screen at the end
    const left = between(string, middle - width * pageSize / 2 - outside, split)
    const right = between(string, middle + width * pageSize / 2 + outside, split)
    const stringLength = STRING_LENGTH * easeOut(progress(time, 0, 0.35))
    const halfHeight = between(stringLength, height * pageSize + outside * 2, split) / 2

    return {
        left,
        right,
        top: height / 2 - halfHeight,
        bottom: height / 2 + halfHeight,
        isOpen: split > 0,
        bow: swing(sincePluck, 11, 58) + swing(time - SPLIT, 14, 44) + swing(time - GROW, 18, 30),
        nameLeft,
        nameShown: Math.max(0, left - HALF_STRING - nameLeft), // how much of the name has come out from behind the string
        pageSize,
        skyOpen: easeOut(progress(time, SPLIT, END)),
        hazeCleared: progress(time, GROW + 0.3, END) ** 1.4
    }
}
