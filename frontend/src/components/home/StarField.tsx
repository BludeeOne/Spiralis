import { useEffect, useRef } from 'react'

type Star = {
    dx: number
    dy: number
    radius: number
    phase: number
    speed: number
    brightness: number
    color: string
}

const COLORS = ['#f6ead6', '#f6ead6', '#f4c3c6', '#b9aef4']

// Stars are placed around the center of the spiral, spread wide enough to
// still cover the corners as the whole field turns.
const createStars = (width: number, height: number): Star[] =>
    Array.from({ length: Math.min(1100, Math.floor(width * height / 900)) }, (_, i) => ({
        dx: (Math.random() - 0.5) * width * 1.7,
        dy: (Math.random() - 0.5) * height * 2,
        radius: Math.random() * 1.2 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 2.5 + 0.5,
        brightness: Math.random() * 0.6 + 0.3,
        color: COLORS[i % COLORS.length]
    }))

export function StarField() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')

        if (!canvas || !context) return

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
        let animationFrame = 0
        let visible = false
        let stars: Star[] = []
        let width = 0
        let height = 0

        const draw = (time: number) => {
            const elapsed = time / 1000

            // Slowly turn the field around the spiral. These match where
            // hero-strings.png (1280 wide, never under 900px) puts its center.
            const centerX = width * 0.77
            const centerY = height - 475 * Math.max(width, 900) / 1280
            const cos = Math.cos(-elapsed * 0.008)
            const sin = Math.sin(-elapsed * 0.008)

            context.clearRect(0, 0, width, height)

            stars.forEach((star) => {
                const twinkle = (Math.sin(elapsed * star.speed + star.phase) + 1) / 2

                context.globalAlpha = star.brightness * (0.35 + twinkle * 0.65)
                context.fillStyle = star.color
                context.beginPath()
                context.arc(
                    centerX + star.dx * cos - star.dy * sin,
                    centerY + star.dx * sin + star.dy * cos,
                    star.radius, 0, Math.PI * 2
                )
                context.fill()
            })
        }

        const loop = (time: number) => {
            draw(time)
            animationFrame = requestAnimationFrame(loop)
        }

        // Animate only while on screen; hold still if the visitor asked for less motion.
        const update = () => {
            cancelAnimationFrame(animationFrame)
            if (reducedMotion.matches) draw(0)
            else if (visible) animationFrame = requestAnimationFrame(loop)
        }

        const resize = () => {
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)

            width = canvas.offsetWidth
            height = canvas.offsetHeight
            canvas.width = width * pixelRatio
            canvas.height = height * pixelRatio
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

            stars = createStars(width, height)
            update()
        }

        const resizeObserver = new ResizeObserver(resize)
        const visibilityObserver = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            update()
        })

        resizeObserver.observe(canvas)
        visibilityObserver.observe(canvas)
        reducedMotion.addEventListener('change', update)

        return () => {
            cancelAnimationFrame(animationFrame)
            resizeObserver.disconnect()
            visibilityObserver.disconnect()
            reducedMotion.removeEventListener('change', update)
        }
    }, [])

    return <canvas ref={canvasRef} className="star-field" aria-hidden="true" />
}
