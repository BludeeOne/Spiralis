// Sand on a drum skin. When the skin rings, sand bounces off the parts that move
// and gathers along the lines that stay still. Positions run from -1 to 1 across the skin.

type Note = { petals: number; pitch: number; ringStrength: number; ringPitch: number }

export type Grain = {
    x: number
    y: number
    offsetX: number // keeps the lines of sand loose instead of hair thin
    offsetY: number
    size: number
    isRed: boolean
    looseness: number // 0 for the few grains that stick where they are
    bounce: number
    bounceSpeed: number
}

// Every hit rings one of these, so every hit makes a different pattern.
// The pitches are where the skin is still at the rim, as on a real drum.
const NOTES: Note[] = [
    { petals: 6, pitch: 13.589, ringStrength: 0.62, ringPitch: 11.792 },
    { petals: 4, pitch: 11.065, ringStrength: 0.5, ringPitch: 8.654 },
    { petals: 8, pitch: 16.038, ringStrength: 0.55, ringPitch: 14.931 },
    { petals: 3, pitch: 13.015, ringStrength: 0.55, ringPitch: 11.792 },
    { petals: 5, pitch: 12.339, ringStrength: 0.5, ringPitch: 5.52 }
]

export const PATTERN_COUNT = NOTES.length

const GRAIN_COUNT = 14000
const GRID = 240 // the skin is measured on a grid of this many points each way

const spread = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.82

// The Bessel function J, which describes how a round skin moves from its center out.
const bessel = (order: number, x: number) => {
    const slices = 48
    let sum = 0

    for (let i = 0; i < slices; i++) {
        const angle = (i + 0.5) / slices * Math.PI
        sum += Math.cos(order * angle - x * Math.sin(angle))
    }

    return sum / slices
}

export const createGrains = (): Grain[] =>
    Array.from({ length: GRAIN_COUNT }, (_, i) => {
        const angle = Math.random() * Math.PI * 2
        const radius = Math.sqrt(Math.random()) * 0.98

        return {
            x: radius * Math.cos(angle),
            y: radius * Math.sin(angle),
            offsetX: spread() * 0.034,
            offsetY: spread() * 0.046,
            size: 2.8 + Math.random() * 2.8,
            isRed: i % 6 === 0,
            looseness: Math.random() < 0.07 ? 0 : 0.55 + Math.random() * 0.45,
            bounce: Math.random() ** 2,
            bounceSpeed: 13 + Math.random() * 14
        }
    })

// For every point of the grid: how far the nearest still line is, and which way (x, y).
export const createPattern = (index: number) => {
    const { petals, pitch, ringStrength, ringPitch } = NOTES[index]
    const height = new Float32Array(GRID * GRID)
    const pattern = new Float32Array(GRID * GRID * 3)
    const toSkin = (i: number) => i / (GRID - 1) * 2 - 1

    // How the skin moves only depends on the radius, so work that out once. Corners reach 1.42.
    const steps = 240
    const profile = Array.from({ length: steps * 1.42 + 2 }, (_, i) => [
        bessel(petals, pitch * i / steps),
        bessel(0, ringPitch * i / steps) * ringStrength
    ])

    for (let row = 0; row < GRID; row++) {
        for (let column = 0; column < GRID; column++) {
            const x = toSkin(column)
            const y = toSkin(row)
            const radius = Math.hypot(x, y) * steps
            const i = Math.floor(radius)
            const between = radius - i
            const [petal, ring] = profile[i].map((value, k) => value + (profile[i + 1][k] - value) * between)

            height[row * GRID + column] = petal * Math.cos(petals * (Math.atan2(y, x) + 0.2)) + ring
        }
    }

    const spacing = 2 / (GRID - 1)
    for (let row = 1; row < GRID - 1; row++) {
        for (let column = 1; column < GRID - 1; column++) {
            const i = row * GRID + column
            const slopeX = (height[i + 1] - height[i - 1]) / 2 / spacing
            const slopeY = (height[i + GRID] - height[i - GRID]) / 2 / spacing
            const slope = Math.hypot(slopeX, slopeY) + 0.25
            const downhill = height[i] > 0 ? -1 : 1

            pattern[i * 3] = Math.min(0.11, Math.abs(height[i]) / slope)
            pattern[i * 3 + 1] = downhill * slopeX / slope
            pattern[i * 3 + 2] = downhill * slopeY / slope
        }
    }

    return pattern
}

// Moves every loose grain a little toward the still lines. An amount of 1 is one frame of a hard hit.
export const shiftGrains = (grains: Grain[], pattern: Float32Array, amount: number) => {
    const toGrid = (position: number) => Math.floor((position + 1) / 2 * (GRID - 1) + 0.5)

    grains.forEach((grain) => {
        const i = (toGrid(grain.y) * GRID + toGrid(grain.x)) * 3
        const reach = pattern[i] * grain.looseness * amount

        grain.x += pattern[i + 1] * reach * 0.22 + spread() * reach * 0.9
        grain.y += pattern[i + 2] * reach * 0.22 + spread() * reach * 0.9

        // Keep it on the skin.
        const radius = Math.hypot(grain.x, grain.y)
        if (radius > 0.98) {
            grain.x *= 0.97 / radius
            grain.y *= 0.97 / radius
        }
    })
}
