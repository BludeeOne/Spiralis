/** sky.ts — where every star of the home page stands, around the center of the spiral */

type Spot = { radius: number, angle: number }
export type Dust = Spot & { size: number, brightness: number, color: string }
export type Star = Dust & {
    glint: number // how far its four points reach, or 0 for a plain round star
    phase: number
    speed: number
}

export const COLORS = ['#f6ead6', '#f6ead6', '#f4c3c6', '#b9aef4']
export const DUST_LEVELS = [0.28, 0.5, 0.8]
const GOLD = '#f0ad2c'

const TAU = Math.PI * 2
const DUST_AREA = 260 // one speck for this many square pixels
const STAR_AREA = 4200
const MOST_DUST = 24000 // so big monitors don't work harder than they need to
const MOST_STARS = 1600

// Random numbers that come out the same every time, so everyone gets the sky that was looked at
// and picked, not a lucky or unlucky one. (The mulberry32 generator.)
const seededRandom = (seed: number) => () => {
    seed = (seed + 0x6D2B79F5) | 0
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
}

// `reach` is the distance from the center of the spiral to the farthest corner, in pixels.
export const createSky = (reach: number): { dust: Dust[], stars: Star[] } => {
    const random = seededRandom(11)
    const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]
    const area = Math.PI * reach * reach

    // Some stars are spread evenly. The others gather along two arms that go on winding
    // outward from the drawn spiral, the way stars gather in a galaxy.
    const createSpot = (shareInArms: number): Spot => {
        if (random() > shareInArms) return { radius: Math.sqrt(random()) * reach, angle: random() * TAU }

        const start = Math.min(130, reach)
        const radius = start + (reach - start) * random() ** 0.8
        const arm = random() < 0.6 ? 0 : Math.PI
        // three numbers added up fall mostly near the middle of the arm
        const offCenter = (random() + random() + random() - 1.5) / 1.5

        return { radius, angle: arm + Math.log(radius / 100) / 0.42 + offCenter * 0.42 }
    }

    const dust = Array.from({ length: Math.min(MOST_DUST, Math.floor(area / DUST_AREA)) }, () => ({
        ...createSpot(0.68),
        size: 0.9 + random() * 0.8,
        brightness: DUST_LEVELS[random() < 0.6 ? 0 : random() < 0.7 ? 1 : 2],
        color: pick(COLORS)
    }))

    const stars = Array.from({ length: Math.min(MOST_STARS, Math.floor(area / STAR_AREA)) }, () => {
        const isBig = random() > 0.93

        return {
            ...createSpot(0.45),
            size: (isBig ? 1.9 : 0.9) + random() * 0.8,
            glint: isBig ? 9 + random() * 11 : 0,
            phase: random() * TAU,
            speed: 0.4 + random() * 1.8,
            brightness: 0.55 + random() * 0.45,
            color: random() < 0.07 ? GOLD : pick(COLORS)
        }
    })

    return { dust, stars }
}
