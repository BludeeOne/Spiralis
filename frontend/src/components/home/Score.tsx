import { useEffect, useRef } from 'react'
import { playWhileVisible } from './playWhileVisible'
import { CLEF, FILLED_HEAD, FOUR, OPEN_HEAD } from './glyphs'

const STEPS = [
    { verb: 'Resonate', tool: 'Microphone', detail: 'Web Audio API, voice processing off, live tuner' },
    { verb: 'Isolate', tool: 'Strum detector', detail: 'Fast vs slow envelope, +6 dB jump = strum, 450 ms of chord kept' },
    { verb: 'Calculate', tool: 'Note finder', detail: 'Window, FFT, spectral peaks, 12-note chroma' },
    { verb: 'Translate', tool: 'Theory engine', detail: 'Chord (180 shapes), key, numerals, next chords, scales' },
    { verb: 'Illuminate', tool: 'The board', detail: 'Chord, key, progression, try next, timeline, BPM, scales, fretboard' }
]

// Twinkle, Twinkle, Little Star, first four bars, as [step, beats].
// Steps count lines and spaces up from the bottom line (E), so middle C is -2.
const BARS = [
    [[-2, 1], [-2, 1], [2, 1], [2, 1]],
    [[3, 1], [3, 1], [2, 2]],
    [[1, 1], [1, 1], [0, 1], [0, 1]],
    [[-1, 1], [-1, 1], [-2, 2]]
]

const CREAM = '#f6ead6'
const LILAC = '#b9aef4'

// The performance, in seconds: the staff is drawn, stars land on the beat as notes,
// the finished tune glows for a while, then the notes fly back into the sky.
const BEAT = 0.8
const FIRST_NOTE = 1.8
const GLOW = FIRST_NOTE + 16 * BEAT + 0.5
const LEAVE = GLOW + 6.5
const REPEAT = LEAVE + 2.6

// How high in the sky each note waits as a star, from 0 (top) to 1.
const STAR_HEIGHTS = [0.1, 0.8, 0.35, 0.95, 0.55, 0.2, 0.7, 0, 0.45, 0.9, 0.25, 0.65, 1, 0.4]

const [clefPath, fourPath, filledHeadPath, openHeadPath] = [CLEF, FOUR, FILLED_HEAD, OPEN_HEAD].map((path) => new Path2D(path))

// Goes from 0 to 1 with a soft start and end.
const ease = (progress: number) => {
    const t = Math.max(0, Math.min(1, progress))
    return t * t * (3 - 2 * t)
}

// Cream at 0, marigold at 1.
const noteColor = (glow: number) => `rgb(${246 - 6 * glow}, ${234 - 61 * glow}, ${214 - 170 * glow})`

type Point = [x: number, y: number]
type Curve = (x: number) => number
type Note = { line: number; x: number; step: number; beats: number; start: number; star: Point }
type Barline = { line: number; x: number; isEnd: boolean }
type Star = { x: number; y: number; radius: number; brightness: number }

// A smooth wave through the given points.
const curveThrough = (points: Point[]): Curve => (x) => {
    let i = 0
    while (i < points.length - 2 && x > points[i + 1][0]) i++

    const [x0, y0] = points[i]
    const [x1, y1] = points[i + 1]
    const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))

    return y0 + (y1 - y0) * t * t * (3 - 2 * t)
}

// Works out where everything goes. `words` are the top left corners of the five steps.
const layOut = (width: number, height: number, words: Point[]) => {
    const wide = width >= 1000
    const gap = wide ? 14 : Math.min(10, width / 42) // between two staff lines
    const left = words[0][0]
    const right = width - left

    // Wide: one staff riding a wave above the words. Narrow: two staves above the list.
    const curves = wide
        ? [curveThrough([
            ...words.map(([x, y]): Point => [x + 80, y - 92]),
            [right + 60, words[4][1] - 116]
        ])]
        : [0, 1].map((row) => {
            const y = words[0][1] - 232 + row * 118
            const span = right - left

            return curveThrough([[left, y + 8], [left + span * 0.35, y - 8], [left + span * 0.75, y + 9], [right, y - 3]])
        })

    const notes: Note[] = []
    const barlines: Barline[] = []
    const barsPerLine = BARS.length / curves.length
    let start = 0

    // The stars wait between the words and the sand, or around the staves on narrow screens.
    const wordsTop = Math.min(...words.map(([, y]) => y))
    const skyTop = wide ? wordsTop + 215 : wordsTop - 330
    const skyBottom = wide ? height - Math.max(205, width * 0.16) : wordsTop - 24
    const starFor = (i: number): Point => [
        30 + ((i * 0.382 + 0.09) % 1) * (width - 60),
        skyTop + STAR_HEIGHTS[i] * (skyBottom - skyTop)
    ]

    const noteWidth = (beats: number) => (beats === 2 ? 1.6 : 1)

    curves.forEach((_, line) => {
        const bars = BARS.slice(line * barsPerLine, (line + 1) * barsPerLine)
        const units = bars.reduce((sum, bar) => sum + bar.reduce((s, [, beats]) => s + noteWidth(beats), 0) + 0.45, 0)

        // The first line leaves room for the clef and the 4/4, the second for the clef.
        let x = left + gap * (line === 0 ? 6.9 : 4.4)
        const unit = (right - x) / units

        bars.forEach((bar, i) => {
            const isLast = i === bars.length - 1

            x += unit * 0.1
            bar.forEach(([step, beats]) => {
                notes.push({ line, x: x + gap * 0.6, step, beats, start, star: starFor(notes.length) })
                start += beats
                x += unit * noteWidth(beats)
            })
            x += unit * 0.35

            barlines.push({ line, x: isLast ? right : x - unit * 0.25, isEnd: isLast && line === curves.length - 1 })
        })
    })

    return { gap, left, right, curves, notes, barlines }
}

// `time` is the moment in the performance, `seconds` keeps running so waiting stars twinkle.
const drawScore = (
    context: CanvasRenderingContext2D,
    { gap, left, right, curves, notes, barlines }: ReturnType<typeof layOut>,
    time: number,
    seconds: number
) => {
    const staffFade = 1 - ease((time - LEAVE) / 1.2)
    const staffEnd = left + (right - left) * ease(time / FIRST_NOTE)

    // Where a step sits on the wave, and how far the wave leans there.
    const spot = (line: number, x: number, step: number) => {
        const curve = curves[line]
        const lean = Math.atan2(curve(x + 4) - curve(x - 4), 8)
        const offset = (4 - step) * gap / 2

        return { x: x - Math.sin(lean) * offset, y: curve(x) + Math.cos(lean) * offset, lean }
    }

    const drawGlyph = (path: Path2D, x: number, y: number, lean: number) => {
        context.save()
        context.translate(x, y)
        context.rotate(lean)
        context.scale(gap / 250, -gap / 250)
        context.fill(path)
        context.restore()
    }

    const drawLine = (from: Point, to: Point, lineWidth: number) => {
        context.lineWidth = lineWidth
        context.beginPath()
        context.moveTo(...from)
        context.lineTo(...to)
        context.stroke()
    }

    curves.forEach((_, line) => {
        context.strokeStyle = LILAC
        context.globalAlpha = 0.75 * staffFade
        context.lineWidth = Math.max(1, gap * 0.1)

        for (let step = 0; step <= 8; step += 2) {
            context.beginPath()
            for (let x = left; x < staffEnd; x += 4) {
                const p = spot(line, x, step)
                context.lineTo(p.x, p.y)
            }
            const end = spot(line, staffEnd, step)
            context.lineTo(end.x, end.y)
            context.stroke()
        }

        context.fillStyle = CREAM
        context.globalAlpha = ease((time - 0.5) / 0.6) * staffFade

        const clef = spot(line, left + gap * 0.5, 2)
        drawGlyph(clefPath, clef.x, clef.y, clef.lean)

        if (line === 0) {
            for (const step of [2, 6]) {
                const four = spot(line, left + gap * 3.9, step)
                drawGlyph(fourPath, four.x, four.y, four.lean)
            }
        }
    })

    context.strokeStyle = LILAC
    barlines.forEach(({ line, x, isEnd }) => {
        // Each one appears just after the staff reaches it.
        const delay = 0.9 + (x - left) / (right - left) * 0.9
        context.globalAlpha = 0.9 * ease((time - delay) / 0.3) * staffFade

        const drawBar = (barX: number, lineWidth: number) => {
            const bottom = spot(line, barX, 0)
            const top = spot(line, barX, 8)
            drawLine([bottom.x, bottom.y], [top.x, top.y], lineWidth)
        }

        if (isEnd) {
            drawBar(x - gap * 0.25, gap * 0.5)
            drawBar(x - gap * 0.95, gap * 0.14)
        } else {
            drawBar(x, gap * 0.14)
        }
    })

    notes.forEach(({ line, x, step, beats, start, star: [starX, starY] }, i) => {
        const landing = FIRST_NOTE + start * BEAT
        const flight = ease((time - landing + 1.5) / 1.5) * (1 - ease((time - LEAVE) / 2.4))
        const noteness = ease((time - landing + 0.12) / 0.3) * (1 - ease((time - LEAVE) / 0.5))
        const p = spot(line, x, step)

        // The star, on an arc between its place in the sky and its place on the staff.
        if (noteness < 1) {
            const arc = Math.sin(flight * Math.PI)
            const radius = 1.9 + Math.sin(seconds * 2.2 + i) * 0.5 + arc * 1.4

            context.fillStyle = CREAM
            context.globalAlpha = 1 - noteness
            context.beginPath()
            for (let point = 0; point < 8; point++) {
                const angle = point * Math.PI / 4 + i
                const reach = radius * (point % 2 ? 0.55 : 2)
                context.lineTo(
                    starX + (p.x - starX) * flight + Math.cos(angle) * reach,
                    starY + (p.y - starY) * flight - arc * 60 + Math.sin(angle) * reach
                )
            }
            context.fill()
        }

        if (noteness === 0) return

        // A note flashes marigold as it lands. Once the tune is complete, they all light up in turn.
        const flash = time < GLOW ? 1 - ease((time - landing) / 1.1) : 0
        const glow = Math.max(flash, ease((time - GLOW - start * 0.09) / 0.35))
        const headWidth = gap * 1.18

        context.fillStyle = context.strokeStyle = noteColor(glow)
        context.globalAlpha = noteness

        // Middle C sits on its own short line below the staff.
        if (step === -2) {
            const from = spot(line, x - headWidth * 0.85, step)
            const to = spot(line, x + headWidth * 0.85, step)
            drawLine([from.x, from.y], [to.x, to.y], Math.max(1.2, gap * 0.13))
        }

        const pop = 1 + 0.35 * (1 - ease((time - landing) / 0.35))
        const stem = gap * 3.35 * ease((time - landing + 0.05) / 0.3)

        context.save()
        context.translate(p.x, p.y)
        context.rotate(p.lean)
        context.scale(pop, pop)
        drawGlyph(beats === 2 ? openHeadPath : filledHeadPath, -headWidth / 2, 0, 0)
        context.fillRect(headWidth / 2 - gap * 0.13, -gap * 0.17 - stem, gap * 0.13, stem)
        context.restore()
    })
}

const createStars = (width: number, height: number): Star[] =>
    Array.from({ length: Math.min(420, Math.floor(width * height / 2600)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() + 0.4,
        brightness: Math.random() * 0.45 + 0.15
    }))

const drawStars = (context: CanvasRenderingContext2D, stars: Star[]) => {
    context.fillStyle = CREAM

    stars.forEach(({ x, y, radius, brightness }) => {
        context.globalAlpha = brightness
        context.beginPath()
        context.arc(x, y, radius, 0, Math.PI * 2)
        context.fill()
    })
}

export function Score() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const stepsRef = useRef<HTMLOListElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const steps = stepsRef.current
        const context = canvas?.getContext('2d')

        if (!canvas || !steps || !context) return

        let width = 0
        let height = 0
        let stars: Star[] = []
        let layout: ReturnType<typeof layOut> | null = null
        let inView = false
        let startedAt: number | null = null

        const stop = playWhileVisible(canvas, {
            resize: () => {
                const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
                const box = canvas.getBoundingClientRect()
                const words = Array.from(steps.children, (step): Point => {
                    const rect = step.getBoundingClientRect()
                    return [rect.left - box.left, rect.top - box.top]
                })

                width = box.width
                height = box.height
                canvas.width = width * pixelRatio
                canvas.height = height * pixelRatio
                context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

                stars = createStars(width, height)
                layout = layOut(width, height, words)
            },
            draw: (seconds, still) => {
                if (!layout) return
                if (inView) startedAt ??= seconds

                // Standing still shows the finished tune.
                const time = still ? LEAVE : startedAt === null ? 0 : (seconds - startedAt) % REPEAT

                context.clearRect(0, 0, width, height)
                drawStars(context, stars)
                drawScore(context, layout, time, seconds)
            }
        })

        // The tune waits until enough of the section shows to see the staff.
        const startObserver = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting
        }, { threshold: 0.35 })
        startObserver.observe(canvas)

        return () => {
            stop()
            startObserver.disconnect()
        }
    }, [])

    return (
        <>
            <canvas
                ref={canvasRef}
                className="score"
                role="img"
                aria-label="Sheet music: the first four bars of Twinkle, Twinkle, Little Star"
            />

            <ol ref={stepsRef} className="score-steps">
                {STEPS.map(({ verb, tool, detail }) => (
                    <li key={verb}>
                        <h3>{verb}</h3>
                        <p className="score-tool">{tool}</p>
                        <p className="score-detail">{detail}</p>
                    </li>
                ))}
            </ol>
        </>
    )
}
