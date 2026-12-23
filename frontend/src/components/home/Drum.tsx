import { useEffect, useRef } from 'react'
import { createGrains, createPattern, PATTERN_COUNT, shiftGrains } from './drumSand'
import { easeStep } from './playWhileVisible'

// Where the skin is in drum-bare.png, in that picture's pixels.
const PICTURE = { width: 1500, height: 1180 }
const SKIN = { x: 750, y: 470, radiusX: 627, radiusY: 332 }

const SETTLE_SECONDS = 2.6

// Colors as they sit in the pixels of a canvas: alpha, blue, green, red.
const PINK = 0xffa4a9e9
const RED = 0xff1c10a8
const OXBLOOD = 0xff08033d

export function Drum() {
    const buttonRef = useRef<HTMLButtonElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const button = buttonRef.current
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')

        if (!button || !canvas || !context) return

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
        const grains = createGrains()
        const patterns: Float32Array[] = []
        const patternAt = (index: number) => (patterns[index] ??= createPattern(index))

        let scale = 1 // canvas pixels per picture pixel
        let image = context.createImageData(1, 1)
        let pixels = new Uint32Array(image.data.buffer)

        let current = 0
        let animationFrame = 0
        let lastFrame = 0
        let lastHit = -Infinity
        let isOver = false
        let tremble = 0 // eases between 0 and 1 as the pointer comes and goes
        let hop = 0 // how high the sand jumps, in picture pixels

        // Writes the grains straight into the pixels, which is much faster than drawing 14,000 squares.
        const drawSand = (seconds: number) => {
            const { width, height } = image

            pixels.fill(0)

            const stamp = (x: number, y: number, size: number, color: number) => {
                const left = Math.round(x * scale)
                const top = Math.round(y * scale)
                const side = Math.max(1, Math.round(size * scale))

                for (let row = Math.max(0, top); row < Math.min(height, top + side); row++) {
                    const start = row * width + left
                    for (let i = start; i < start + side; i++) pixels[i] = color
                }
            }

            // Shadows first, so no grain ends up under one.
            for (const isShadow of [true, false]) {
                for (const grain of grains) {
                    const x = SKIN.x + (grain.x + grain.offsetX) * SKIN.radiusX
                    const y = SKIN.y + (grain.y + grain.offsetY) * SKIN.radiusY
                    const lift = (hop * grain.bounce + tremble * 7 * grain.bounce ** 2)
                        * Math.abs(Math.sin(grain.bounceSpeed * seconds + grain.offsetX * 200))

                    if (isShadow) stamp(x + 4 + lift * 0.12, y + 5, grain.size, PINK)
                    else stamp(x, y - lift, grain.size, grain.isRed ? RED : OXBLOOD)
                }
            }

            context.putImageData(image, 0, 0)
        }

        const loop = (time: number) => {
            animationFrame = requestAnimationFrame(loop)

            const elapsed = Math.max(0, time - lastFrame) / 1000
            const sinceHit = Math.max(0, time - lastHit) / 1000
            lastFrame = time

            // Easing toward the fading hop keeps a second hit from making the sand skip.
            hop += (150 * Math.exp(-sinceHit * 2.1) - hop) * easeStep(elapsed, 0.04)
            tremble += (Number(isOver) - tremble) * easeStep(elapsed, 0.2)

            if (sinceHit < SETTLE_SECONDS) {
                const strength = Math.min(1, 1.5 * Math.exp(-sinceHit * 0.55), (SETTLE_SECONDS - sinceHit) * 2)
                shiftGrains(grains, patternAt(current), Math.min(2.2, elapsed * 60) * strength)
            }
            drawSand(time / 1000)

            const shake = 5 * Math.exp(-sinceHit * 5.5) + tremble * 0.35
            const x = Math.sin(time * 0.11) * shake
            const y = Math.cos(time * 0.093) * shake
            const turn = Math.sin(time * 0.08) * shake * 0.07
            button.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`

            // Everything has come to rest.
            if (sinceHit > SETTLE_SECONDS && !isOver && tremble < 0.01) {
                cancelAnimationFrame(animationFrame)
                animationFrame = 0
                hop = tremble = 0
                button.style.transform = ''
                drawSand(0)
            }
        }

        const wake = () => {
            if (animationFrame) return
            lastFrame = performance.now()
            animationFrame = requestAnimationFrame(loop)
        }

        // With reduced motion the sand is simply in its new place.
        const settleAtOnce = () => {
            for (let i = 0; i < 70; i++) shiftGrains(grains, patternAt(current), 1)
            drawSand(0)
        }

        const ring = () => {
            if (reducedMotion.matches) return settleAtOnce()
            lastHit = performance.now()
            wake()
        }

        const hit = () => {
            current = (current + 1) % PATTERN_COUNT
            ring()
        }
        const enter = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || reducedMotion.matches) return
            isOver = true
            wake()
        }
        const leave = () => { isOver = false }

        const resizeObserver = new ResizeObserver(() => {
            scale = canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 2) / PICTURE.width
            canvas.width = PICTURE.width * scale
            canvas.height = PICTURE.height * scale
            image = context.createImageData(canvas.width, canvas.height)
            pixels = new Uint32Array(image.data.buffer)
            drawSand(performance.now() / 1000)
        })

        // The sand starts out scattered. The first time the drum shows, it rings on its own.
        const visibilityObserver = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return
            visibilityObserver.disconnect()
            ring()
        }, { threshold: 0.35 })

        resizeObserver.observe(canvas)
        visibilityObserver.observe(button)
        button.addEventListener('click', hit)
        button.addEventListener('pointerenter', enter)
        button.addEventListener('pointerleave', leave)

        return () => {
            cancelAnimationFrame(animationFrame)
            resizeObserver.disconnect()
            visibilityObserver.disconnect()
            button.removeEventListener('click', hit)
            button.removeEventListener('pointerenter', enter)
            button.removeEventListener('pointerleave', leave)
            button.style.transform = ''
        }
    }, [])

    return (
        <button ref={buttonRef} type="button" className="home-drum" aria-label="Hit the drum">
            <img src="/home/drum-bare.png" alt="" width={PICTURE.width} height={PICTURE.height} loading="lazy" />
            <canvas ref={canvasRef} aria-hidden="true" />
        </button>
    )
}
