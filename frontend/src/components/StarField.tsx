
import { useEffect, useRef } from 'react'

const TURNS = 0.8

type Star = {
    dx: number
    dy: number
    radius: number
    phase: number
    speed: number
    brightness: number
    color: string
}

const createStars = (
    width: number,
    height: number,
    scale: number
): Star[] => {
    const stars: Star[] = []
    const count = Math.min(2600, Math.max(900, Math.floor(width * height / 450)))
    const spiralCount = Math.floor(count * 0.3)

    const colors = [
        '239, 235, 225',
        '239, 235, 225',
        '239, 235, 225',
        '180, 171, 255',
        '250, 194, 83'
    ]

    // Background stars
    for (let i = 0; i < count - spiralCount; i++) {
        const x = Math.random() * width
        const y = Math.random() * height

        stars.push({
            dx: x - width / 2,
            dy: y - height / 2,
            radius: Math.random() * 1.3 + 0.35,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 2.5 + 0.5,
            brightness: Math.random() * 0.65 + 0.3,
            color: colors[Math.floor(Math.random() * colors.length)]
        })
    }

    // Spiral arm stars
    for (let i = 0; i < spiralCount; i++) {
        const arm = Math.floor(Math.random() * 3)
        const t = Math.random()

        const angle = t * TURNS * 2 * Math.PI + arm * (2 * Math.PI / 3)
        const radius = t * Math.max(width, height) * 0.8
        const spread = 4 + t * 35

        const x = radius * Math.cos(angle)
        const y = radius * Math.sin(angle)

        stars.push({
            dx: x + (Math.random() - 0.5) * spread * 2,
            dy: y + (Math.random() - 0.5) * spread * 2,
            radius: Math.random() * 1.5 + 0.4,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 2.8 + 0.6,
            brightness: Math.random() * 0.6 + 0.35,
            color: colors[Math.floor(Math.random() * colors.length)]
        })
    }

    return stars
}

export function StarField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')

        if (!canvas || !context) return

        let animationFrame = 0
        let stars: Star[] = []
        let width = 0
        let height = 0
        let centerX = 0
        let centerY = 0
        let startTime = 0

        const resize = () => {
            const hero = canvas.parentElement
            const visual = hero?.querySelector('.hero-visual')

            if (!hero || !visual) return

            const heroRect = hero.getBoundingClientRect()
            const visualRect = visual.getBoundingClientRect()
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)

            width = heroRect.width
            height = heroRect.height

            canvas.width = width * pixelRatio
            canvas.height = height * pixelRatio

            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

            centerX = visualRect.left - heroRect.left + visualRect.width / 2
            centerY = visualRect.top - heroRect.top + visualRect.height / 2

            const scale = visualRect.width / 400

            stars = createStars(width, height, scale)
        }

        const draw = (time: number) => {
            if (!startTime) startTime = time

            const elapsed = (time - startTime) / 1000

            // Slowly rotate the entire galaxy
            const rotation = elapsed * 0.012
            const cos = Math.cos(rotation)
            const sin = Math.sin(rotation)

            context.clearRect(0, 0, width, height)

            // Purple galaxy haze
            const hazeRadius = Math.max(width, height) * 0.55
            const haze = context.createRadialGradient(
                centerX,
                centerY,
                0,
                centerX,
                centerY,
                hazeRadius
            )

            haze.addColorStop(0, 'rgba(120, 100, 255, 0.28)')
            haze.addColorStop(0.3, 'rgba(120, 100, 255, 0.14)')
            haze.addColorStop(1, 'rgba(120, 100, 255, 0)')

            context.fillStyle = haze
            context.fillRect(0, 0, width, height)

            // Draw rotating and twinkling stars
            stars.forEach((star) => {
                const x = centerX + star.dx * cos - star.dy * sin
                const y = centerY + star.dx * sin + star.dy * cos

                const twinkle = (Math.sin(elapsed * star.speed + star.phase) + 1) / 2
                const opacity = star.brightness * (0.35 + twinkle * 0.65)

                context.beginPath()
                context.arc(x, y, star.radius, 0, Math.PI * 2)
                context.fillStyle = `rgba(${star.color}, ${opacity})`
                context.fill()
            })

            animationFrame = requestAnimationFrame(draw)
        }

        resize()

        animationFrame = requestAnimationFrame(draw)
        window.addEventListener('resize', resize)

        return () => {
            cancelAnimationFrame(animationFrame)
            window.removeEventListener('resize', resize)
        }
    }, [])

    return <canvas ref={canvasRef} className="star-field" aria-hidden="true" />
}
