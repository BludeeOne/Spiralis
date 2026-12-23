import { useEffect, useRef } from 'react'

// Guitar cable: runs in from the right edge, loops once and ends in a plug on the left.
const PATH = 'M 1330 34 C 1130 -20 1010 40 960 120 C 905 210 770 200 790 118 C 808 48 930 76 900 158 C 860 262 560 120 380 150 C 320 160 300 172 262 172'
const END = [262, 172]
const PLUG_TIP = -192 // measured from the end of the cable

const PIECES = 260 // the cable is redrawn as this many short lines
const FEED_SECONDS = 2.3
const JOLT_SECONDS = 1.6
const SPARK_SECONDS = 0.75
const ZAP_PAUSE = 0.9 // the shortest time between two jolts

// Angle, length and color of each lightning bolt around the tip.
const BOLTS = [
    { angle: -2.15, length: 80, color: 'var(--cream)' },
    { angle: 2.25, length: 80, color: 'var(--cream)' },
    { angle: -1.3, length: 72, color: 'var(--marigold)' },
    { angle: 1.4, length: 72, color: 'var(--marigold)' }
]

type Point = [x: number, y: number]

const toPath = (points: Point[]) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
const randomUpTo = (limit: number) => (Math.random() - 0.5) * 2 * limit

// A jagged bolt that starts wide at (x, y) and tapers to a point.
const boltPath = (x: number, y: number, angle: number, length: number, width: number) => {
    const bends = 4
    const left: Point[] = []
    const right: Point[] = []

    for (let i = 0; i <= bends; i++) {
        const along = length * i / bends
        const zigzag = i > 0 && i < bends ? (i % 2 ? 1 : -1) * length * 0.12 + randomUpTo(3) : 0
        const half = width * (1 - i / bends)
        const at = (side: number): Point => [
            x + Math.cos(angle) * along - Math.sin(angle) * (zigzag + side),
            y + Math.sin(angle) * along + Math.cos(angle) * (zigzag + side)
        ]

        left.push(at(half))
        right.unshift(at(-half))
    }

    return toPath([...left, ...right]) + 'Z'
}

export function Cable() {
    const svgRef = useRef<SVGSVGElement>(null)
    const wireRef = useRef<SVGPathElement>(null)
    const shadowRef = useRef<SVGPathElement>(null)
    const plugRef = useRef<SVGGElement>(null)
    const boltsRef = useRef<SVGGElement>(null)
    const hoverAreaRef = useRef<SVGPathElement>(null)

    useEffect(() => {
        const svg = svgRef.current
        const wire = wireRef.current
        const shadow = shadowRef.current
        const plug = plugRef.current
        const bolts = boltsRef.current
        const hoverArea = hoverAreaRef.current

        // With reduced motion the cable simply lies there, plugged in.
        if (!svg || !wire || !shadow || !plug || !bolts || !hoverArea) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        const length = wire.getTotalLength()
        const points = Array.from({ length: PIECES + 1 }, (_, i): Point => {
            const { x, y } = wire.getPointAtLength(length * i / PIECES)
            return [x, y]
        })
        const directions = points.map((_, i): Point => {
            const [x0, y0] = points[Math.max(0, i - 1)]
            const [x1, y1] = points[Math.min(PIECES, i + 1)]
            const distance = Math.hypot(x1 - x0, y1 - y0)
            return [(x1 - x0) / distance, (y1 - y0) / distance]
        })

        let animationFrame = 0
        let feedFrom = 0 // how much of the cable starts out past the right edge, from 0 to 1
        let feedStart = 0
        let joltStart = -Infinity
        let lastFlicker = 0
        let state: 'hidden' | 'feeding' | 'pluggedIn' = 'hidden'

        // Draws the first part of the cable with the plug on its end.
        // `sinceJolt` is in seconds: a wave runs from the plug up the cable and dies down.
        const drawCable = (progress: number, sinceJolt = JOLT_SECONDS) => {
            const strength = sinceJolt < JOLT_SECONDS ? 15 * Math.min(1, sinceJolt / 0.05) * Math.exp(-sinceJolt * 3.2) : 0
            const end = Math.max(1, progress * PIECES)

            const pointAt = (position: number): Point => {
                const i = Math.min(PIECES - 1, Math.floor(position))
                const between = position - i
                const fromPlug = (PIECES - position) * length / PIECES
                const wave = strength * Math.sin(fromPlug * 0.034 - sinceJolt * 26)
                    * Math.min(1, 0.25 + fromPlug / 160) * Math.exp(-fromPlug / 900)

                return [
                    points[i][0] + (points[i + 1][0] - points[i][0]) * between - directions[i][1] * wave,
                    points[i][1] + (points[i + 1][1] - points[i][1]) * between + directions[i][0] * wave
                ]
            }

            const visible = Array.from({ length: Math.ceil(end) }, (_, i) => pointAt(i))
            const [endX, endY] = pointAt(end)
            const path = toPath([...visible, [endX, endY]])
            wire.setAttribute('d', path)
            shadow.setAttribute('d', path)

            const [directionX, directionY] = directions[Math.round(end)]
            const kick = strength * 0.55 * Math.sin(sinceJolt * 30)
            const angle = Math.atan2(-directionY, -directionX) * 180 / Math.PI + kick * 0.5
            plug.setAttribute('transform', `translate(${endX + Math.abs(kick)} ${endY}) rotate(${angle})`)
        }

        const drawSparks = (sinceJolt: number, time: number) => {
            // One short blink partway through makes it feel electric.
            const isOn = sinceJolt < SPARK_SECONDS && !(sinceJolt > 0.3 && sinceJolt < 0.38)

            bolts.style.display = isOn ? '' : 'none'
            if (!isOn || time - lastFlicker < 60) return

            lastFlicker = time
            const size = 1 - sinceJolt * 0.5

            BOLTS.forEach(({ angle, length: boltLength }, i) => {
                bolts.children[i].setAttribute('d', boltPath(
                    PLUG_TIP + Math.cos(angle) * 14,
                    Math.sin(angle) * 14,
                    angle + randomUpTo(0.18),
                    boltLength * size * (1 + randomUpTo(0.15)),
                    13 * size
                ))
            })
        }

        const loop = (time: number) => {
            animationFrame = requestAnimationFrame(loop)

            if (state === 'feeding') {
                const t = Math.min(1, Math.max(0, time - feedStart) / 1000 / FEED_SECONDS)
                const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2

                drawCable(feedFrom + (1 - feedFrom) * eased)
                if (t < 1) return

                state = 'pluggedIn'
                joltStart = time
            }

            const sinceJolt = Math.max(0, time - joltStart) / 1000
            drawCable(1, sinceJolt)
            drawSparks(sinceJolt, time)

            if (sinceJolt > JOLT_SECONDS) {
                cancelAnimationFrame(animationFrame)
                animationFrame = 0
            }
        }

        const zap = () => {
            const now = performance.now()
            if (state !== 'pluggedIn' || now - joltStart < ZAP_PAUSE * 1000) return

            joltStart = now
            if (!animationFrame) animationFrame = requestAnimationFrame(loop)
        }

        // Wait out of sight until the cable's place on the page is on screen.
        svg.style.visibility = 'hidden'
        const visibilityObserver = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return
            visibilityObserver.disconnect()

            // Narrow screens crop the drawing on the right, so start with the plug just past that edge.
            const drawingWidth = svg.clientWidth / Math.max(svg.clientWidth / 1280, svg.clientHeight / 250)
            feedFrom = Math.max(0, points.findIndex(([x]) => x < drawingWidth + 190)) / PIECES
            feedStart = performance.now()
            state = 'feeding'

            drawCable(feedFrom)
            svg.style.visibility = ''
            animationFrame = requestAnimationFrame(loop)
        }, { threshold: 0.6 })

        visibilityObserver.observe(svg)
        hoverArea.addEventListener('pointerenter', zap)
        hoverArea.addEventListener('click', zap)

        return () => {
            cancelAnimationFrame(animationFrame)
            visibilityObserver.disconnect()
            hoverArea.removeEventListener('pointerenter', zap)
            hoverArea.removeEventListener('click', zap)
            svg.style.visibility = ''
            drawCable(1)
        }
    }, [])

    return (
        <svg ref={svgRef} className="home-cable" viewBox="0 0 1280 250" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
            <path ref={shadowRef} className="cable-shadow" d={PATH} transform="translate(5 9)" />
            <path ref={wireRef} className="cable-wire" d={PATH} />

            <g ref={plugRef} transform={`translate(${END.join(' ')})`} fill="var(--cream)">
                <rect x="-96" y="-19" width="100" height="38" rx="9" fill="var(--black)" />
                <rect x="-104" y="-14" width="12" height="28" />
                <rect x="-168" y="-8" width="66" height="16" />
                <rect x="-150" y="-8" width="6" height="16" fill="var(--black)" />
                <path d="M-166 -8 L-184 -10 L-194 0 L-184 10 L-166 8 Z" />

                <g ref={boltsRef} className="cable-bolts" style={{ display: 'none' }}>
                    {BOLTS.map(({ angle, color }) => <path key={angle} fill={color} />)}
                </g>
            </g>

            {/* An invisible, wider cable that is easier to hit. */}
            <path ref={hoverAreaRef} className="cable-hover" d={`${PATH} L ${END[0] + PLUG_TIP} ${END[1]}`} />
        </svg>
    )
}
