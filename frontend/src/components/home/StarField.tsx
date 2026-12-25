import { useEffect, useRef } from 'react'
import { openingSky } from './openingState'
import { playWhileVisible } from './playWhileVisible'
import { COLORS, createSky, DUST_LEVELS, type Dust, type Star } from './sky'

type DustLayer = { path: Path2D, brightness: number, color: string }

const TURN_SPEED = 0.008 // radians per second

// One shape for all the dust of a color and brightness, so thousands of specks take only a few fills.
const createDustLayers = (dust: Dust[]): DustLayer[] =>
    [...new Set(COLORS)].flatMap((color) => DUST_LEVELS.map((brightness) => {
        const path = new Path2D()

        dust.forEach((speck) => {
            if (speck.color !== color || speck.brightness !== brightness) return
            path.rect(Math.cos(speck.angle) * speck.radius, Math.sin(speck.angle) * speck.radius, speck.size, speck.size)
        })

        return { path, brightness, color }
    }))

// Four thin points, like the stars on the star chart.
const drawGlint = (context: CanvasRenderingContext2D, x: number, y: number, long: number, short: number) => {
    context.beginPath()
    for (let point = 0; point < 8; point++) {
        const length = point % 2 ? short : long
        const angle = point * Math.PI / 4

        context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    }
    context.fill()
}

export function StarField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')

        if (!canvas || !context) return

        let dustLayers: DustLayer[] = []
        let stars: Star[] = []
        let width = 0
        let height = 0
        let centerX = 0
        let centerY = 0

        // Stars are fainter behind the headline and the paragraph, to keep them easy to read.
        const quietBehindWords = (x: number, y: number) => {
            const distance = Math.hypot((x - width * 0.27) / (width * 0.25), (y - height * 0.5) / (height * 0.36))

            return Math.min(1, 0.3 + Math.max(0, distance - 0.6) * 1.17)
        }

        return playWhileVisible(canvas, {
            frameGap: () => (openingSky.open < 1 ? 16 : 32),
            resize: () => {
                const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)

                width = canvas.offsetWidth
                height = canvas.offsetHeight
                canvas.width = width * pixelRatio
                canvas.height = height * pixelRatio
                context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

                // These roughly match where strings.png puts the center of the spiral.
                centerX = width * 0.78
                centerY = height - 380 * Math.max(width, 900) / 1280

                const sky = createSky(Math.hypot(centerX, Math.max(centerY, height - centerY)))
                dustLayers = createDustLayers(sky.dust)
                stars = sky.stars
            },
            draw: (seconds) => {
                // Slowly turn the field around the spiral. While the page opens, it unwinds
                // outward from the spiral and brightens as the haze clears.
                const turn = -seconds * TURN_SPEED + (1 - openingSky.open) * 0.8
                const spread = 0.5 + openingSky.open * 0.5
                const shine = 0.35 + openingSky.cleared * 0.65

                context.clearRect(0, 0, width, height)

                context.save()
                context.translate(centerX, centerY)
                context.rotate(turn)
                context.scale(spread, spread)
                dustLayers.forEach(({ path, brightness, color }) => {
                    context.globalAlpha = brightness * shine
                    context.fillStyle = color
                    context.fill(path)
                })
                context.restore()

                stars.forEach((star) => {
                    const x = centerX + Math.cos(star.angle + turn) * star.radius * spread
                    const y = centerY + Math.sin(star.angle + turn) * star.radius * spread

                    if (x < -20 || x > width + 20 || y < -20 || y > height + 20) return

                    const twinkle = (Math.sin(seconds * star.speed + star.phase) + 1) / 2
                    const quiet = quietBehindWords(x, y)

                    context.globalAlpha = star.brightness * (0.45 + twinkle * 0.55) * quiet * shine
                    context.fillStyle = star.color
                    context.beginPath()
                    context.arc(x, y, star.size, 0, Math.PI * 2)
                    context.fill()

                    if (star.glint) drawGlint(context, x, y, star.glint * (0.6 + twinkle * 0.4) * quiet, star.size * 0.55)
                })
            }
        })
    }, [])

    return <canvas ref={canvasRef} className="star-field" aria-hidden="true" />
}
