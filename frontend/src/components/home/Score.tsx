import { useEffect, useRef } from 'react'
import { CLEF, FILLED_HEAD, FOUR, OPEN_HEAD } from './glyphs'

const STEPS = [
    { verb: 'Resonate', tool: 'Microphone', detail: 'Web Audio API, voice processing off, live tuner' },
    { verb: 'Isolate', tool: 'Strum detector', detail: 'Fast vs slow envelope, +6 dB jump = strum, 450 ms of chord sent' },
    { verb: 'Calculate', tool: 'Essentia', detail: 'Window, FFT, spectral peaks, 12-note chroma' },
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
const MARIGOLD = '#f0ad2c'

type Point = [x: number, y: number]
type Curve = (x: number) => number
type Note = { line: number; x: number; step: number; beats: number }
type Barline = { line: number; x: number; isEnd: boolean }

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
const layOut = (width: number, words: Point[]) => {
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
                notes.push({ line, x: x + gap * 0.6, step, beats })
                x += unit * noteWidth(beats)
            })
            x += unit * 0.35

            barlines.push({ line, x: isLast ? right : x - unit * 0.25, isEnd: isLast && line === curves.length - 1 })
        })
    })

    return { gap, left, right, curves, notes, barlines }
}

const drawScore = (context: CanvasRenderingContext2D, { gap, left, right, curves, notes, barlines }: ReturnType<typeof layOut>) => {
    // Where a step sits on the wave, and how far the wave leans there.
    const spot = (line: number, x: number, step: number) => {
        const curve = curves[line]
        const lean = Math.atan2(curve(x + 4) - curve(x - 4), 8)
        const offset = (4 - step) * gap / 2

        return { x: x - Math.sin(lean) * offset, y: curve(x) + Math.cos(lean) * offset, lean }
    }

    const drawGlyph = (path: string, x: number, y: number, lean: number) => {
        context.save()
        context.translate(x, y)
        context.rotate(lean)
        context.scale(gap / 250, -gap / 250)
        context.fill(new Path2D(path))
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
        context.globalAlpha = 0.75
        context.lineWidth = Math.max(1, gap * 0.1)

        for (let step = 0; step <= 8; step += 2) {
            context.beginPath()
            for (let x = left; x < right; x += 4) {
                const p = spot(line, x, step)
                context.lineTo(p.x, p.y)
            }
            const end = spot(line, right, step)
            context.lineTo(end.x, end.y)
            context.stroke()
        }

        context.fillStyle = CREAM
        context.globalAlpha = 1

        const clef = spot(line, left + gap * 0.5, 2)
        drawGlyph(CLEF, clef.x, clef.y, clef.lean)

        if (line === 0) {
            for (const step of [2, 6]) {
                const four = spot(line, left + gap * 3.9, step)
                drawGlyph(FOUR, four.x, four.y, four.lean)
            }
        }
    })

    context.strokeStyle = LILAC
    context.globalAlpha = 0.9
    barlines.forEach(({ line, x, isEnd }) => {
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

    context.fillStyle = context.strokeStyle = MARIGOLD
    context.globalAlpha = 1
    notes.forEach(({ line, x, step, beats }) => {
        const headWidth = gap * 1.18

        // Middle C sits on its own short line below the staff.
        if (step === -2) {
            const from = spot(line, x - headWidth * 0.85, step)
            const to = spot(line, x + headWidth * 0.85, step)
            drawLine([from.x, from.y], [to.x, to.y], Math.max(1.2, gap * 0.13))
        }

        const p = spot(line, x, step)
        context.save()
        context.translate(p.x, p.y)
        context.rotate(p.lean)
        drawGlyph(beats === 2 ? OPEN_HEAD : FILLED_HEAD, -headWidth / 2, 0, 0)
        context.fillRect(headWidth / 2 - gap * 0.13, -gap * 3.52, gap * 0.13, gap * 3.35)
        context.restore()
    })
}

const drawStars = (context: CanvasRenderingContext2D, width: number, height: number) => {
    context.fillStyle = CREAM

    for (let i = 0; i < Math.min(420, width * height / 2600); i++) {
        context.globalAlpha = Math.random() * 0.45 + 0.15
        context.beginPath()
        context.arc(Math.random() * width, Math.random() * height, Math.random() + 0.4, 0, Math.PI * 2)
        context.fill()
    }
}

export function Score() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const stepsRef = useRef<HTMLOListElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const steps = stepsRef.current
        const context = canvas?.getContext('2d')

        if (!canvas || !steps || !context) return

        const draw = () => {
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
            const box = canvas.getBoundingClientRect()
            const words = Array.from(steps.children, (step): Point => {
                const rect = step.getBoundingClientRect()
                return [rect.left - box.left, rect.top - box.top]
            })

            canvas.width = box.width * pixelRatio
            canvas.height = box.height * pixelRatio
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

            drawStars(context, box.width, box.height)
            drawScore(context, layOut(box.width, words))
        }

        // Runs once right away, then whenever the section changes size.
        const resizeObserver = new ResizeObserver(draw)
        resizeObserver.observe(canvas)

        return () => resizeObserver.disconnect()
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
