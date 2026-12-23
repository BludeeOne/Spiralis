import { easeStep } from './playWhileVisible'

// How far the pointer has pushed the haze, kept on a coarse grid over the hero.
// Every spot remembers its own push and drifts home by itself, so a new
// movement adds to what is there and never cuts off an earlier one.
// Distances are in units of the hero picture, which is 1280 wide.
export const FIELD_WIDTH = 64
export const FIELD_HEIGHT = 48
const CELL = 20

const REACH = 105 // size of the soft round push
const DRAG = 1.1 // how much the haze is carried along by a moving pointer
const SPREAD = 420 // how firmly it makes room around the pointer
const FRICTION = 1.7 // how soon it stops gliding
const RETURN = 0.9 // how strongly it is drawn back to where it was
const MAX_PUSH = 120
const MOST_THINNED = 0.7
const THIN_SECONDS = 0.35 // how long the haze takes to thin out under the pointer
const HEAL_SECONDS = 1.8 // and to fill in again

export type Point = { x: number, y: number }

export const createHazeField = () => {
    const cells = Array.from({ length: FIELD_WIDTH * FIELD_HEIGHT }, () => ({ x: 0, y: 0, speedX: 0, speedY: 0, thinned: 0 }))
    // The same pushes as colors for the shader: red is x and green is y,
    // where 128 is no push. Blue is how much the haze has thinned out.
    const pixels = new Uint8Array(cells.length * 4)

    // Moves the haze on by `elapsed` seconds. `from` and `to` are where the pointer was
    // and is, or null when it is away. Returns whether the haze is still moving.
    const move = (elapsed: number, from: Point | null, to: Point | null) => {
        // Long gaps, such as after switching tabs, would make the haze jump.
        const step = Math.min(elapsed, 0.05)
        const heal = Math.exp(-step / HEAL_SECONDS)
        const friction = Math.exp(-FRICTION * step)
        const pathX = from && to ? to.x - from.x : 0
        const pathY = from && to ? to.y - from.y : 0
        const pathLength = Math.hypot(pathX, pathY)
        // How much of the push's own width the pointer crossed. A long path passes each spot only once.
        const crossed = Math.min(1, pathLength / (REACH * 1.77))
        const carried = pathLength ? DRAG * crossed * REACH * 1.77 / pathLength : 0
        const thinning = Math.max(easeStep(step, THIN_SECONDS), crossed * 0.6)
        let isMoving = to !== null

        cells.forEach((cell, index) => {
            if (from && to) {
                const x = (index % FIELD_WIDTH + 0.5) * CELL - from.x
                const y = (Math.floor(index / FIELD_WIDTH) + 0.5) * CELL - from.y

                // Measured from the whole path since the last frame, so a fast swipe leaves no gaps.
                const along = pathLength ? Math.min(1, Math.max(0, (x * pathX + y * pathY) / pathLength ** 2)) : 0
                const awayX = (x - pathX * along) / REACH
                const awayY = (y - pathY * along) / REACH
                const strength = Math.exp(-awayX * awayX - awayY * awayY)

                cell.speedX += strength * (pathX * carried + awayX * SPREAD * step)
                cell.speedY += strength * (pathY * carried + awayY * SPREAD * step)
                // Thins toward a round shape, so resting the pointer never opens a wider hole.
                cell.thinned += Math.max(0, strength * strength * MOST_THINNED - cell.thinned) * thinning
            }

            cell.thinned *= heal
            cell.speedX = (cell.speedX - cell.x * RETURN * step) * friction
            cell.speedY = (cell.speedY - cell.y * RETURN * step) * friction
            cell.x = Math.min(MAX_PUSH, Math.max(-MAX_PUSH, cell.x + cell.speedX * step))
            cell.y = Math.min(MAX_PUSH, Math.max(-MAX_PUSH, cell.y + cell.speedY * step))

            pixels[index * 4] = Math.round(128 + cell.x)
            pixels[index * 4 + 1] = Math.round(128 + cell.y)
            pixels[index * 4 + 2] = Math.round(cell.thinned * 255)
            isMoving ||= Math.abs(cell.x) + Math.abs(cell.y) > 1 || cell.thinned > 0.01
        })

        return isMoving
    }

    move(0, null, null)

    return { pixels, move }
}
