/** Opening.tsx — how the home page starts: a string slides aside, "Made by Erik", and the page zooms in */
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markOpened, openingSky, shouldOpen } from './openingState'
import { END, openingFrame, PLUCK, SLIDE, SPLIT } from './openingFrame'

const SHAKE_AGAIN = 1.1 // seconds between plucks while the page is still loading
const LONGEST_WAIT = 5000 // then it opens anyway
const HURRY = 4 // times faster after a click, a key or a scroll

const loadPage = async () => {
    const strings = new Image()
    strings.src = '/home/strings.png' // the biggest thing in the hero
    await strings.decode()
}

const loadFonts = () => Promise.all([document.fonts.load('62px "Bowlby One"'), document.fonts.load('88px "Sedgwick Ave Display"')])

export function Opening() {
    const [isPlaying, setIsPlaying] = useState(shouldOpen)

    // Drawn over the page and outside of it, because the page itself is made small.
    return isPlaying && createPortal(<OpeningPlayer onEnd={() => setIsPlaying(false)} />, document.body)
}

function OpeningPlayer({ onEnd }: { onEnd: () => void }) {
    const coverRef = useRef<SVGPathElement>(null)
    const stringRef = useRef<SVGPathElement>(null)
    const windingRef = useRef<SVGPathElement>(null)
    const nameRef = useRef<HTMLDivElement>(null)
    const onEndRef = useRef(onEnd)

    // Before the first paint, so the finished page never flashes by.
    useLayoutEffect(() => {
        const page = document.getElementById('root')
        const cover = coverRef.current
        const string = stringRef.current
        const winding = windingRef.current
        const name = nameRef.current

        if (!page || !cover || !string || !winding || !name) return

        let animationFrame = 0
        let lastFrame = 0
        let time = 0
        let sincePluck = -PLUCK
        let speed = 1
        let fontsReady = false
        let pageReady = false

        const draw = () => {
            const width = window.innerWidth
            const height = window.innerHeight
            const frame = openingFrame({ time, sincePluck, width, height, nameWidth: name.offsetWidth })
            const { left, right, top, bottom, bow } = frame
            const side = (x: number, y: number, swing: number) => `Q${x + swing * 2} ${height / 2} ${x} ${y}`
            const outline = frame.isOpen
                ? `M${left} ${top} L${right} ${top} ${side(right, bottom, bow)} L${left} ${bottom} ${side(left, top, -bow)} Z`
                : `M${left} ${top} ${side(left, bottom, bow)}`

            cover.setAttribute('d', `M0 0H${width}V${height}H0Z ${frame.isOpen ? outline : ''}`)
            string.setAttribute('d', outline)
            winding.setAttribute('d', outline)

            name.style.transform = `translate(${frame.nameLeft}px, ${height / 2}px) translateY(-50%)`
            name.style.clipPath = `inset(-20px ${name.offsetWidth - frame.nameShown}px -20px -20px)`

            page.style.transformOrigin = `50% ${height / 2}px`
            page.style.transform = `scale(${frame.pageSize})`
            openingSky.open = frame.skyOpen
            openingSky.cleared = frame.hazeCleared
        }

        const loop = (now: number) => {
            // Long gaps, such as after switching tabs, would skip a part.
            const step = Math.min(0.2, (now - (lastFrame || now)) / 1000) * speed
            lastFrame = now

            const isWaiting = (!fontsReady && time + step > SLIDE) || (!pageReady && time + step > SPLIT)

            // While the page loads, the name stays and the string is plucked again and again.
            if (!isWaiting) time += step
            if (time > SLIDE) sincePluck += step
            else sincePluck = time - PLUCK
            if (isWaiting && sincePluck > SHAKE_AGAIN) sincePluck = 0

            if (time >= END) {
                onEndRef.current()
                return
            }

            draw()
            animationFrame = requestAnimationFrame(loop)
        }

        const hurry = () => { speed = HURRY }
        const hurriedBy = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const

        const openAnyway = setTimeout(() => { fontsReady = pageReady = true }, LONGEST_WAIT)
        loadFonts().catch(() => {}).finally(() => { fontsReady = true })
        loadPage().catch(() => {}).finally(() => { pageReady = true })

        markOpened()
        window.scrollTo(0, 0)
        document.documentElement.classList.add('is-opening')
        hurriedBy.forEach((event) => window.addEventListener(event, hurry, { passive: true }))
        draw()
        animationFrame = requestAnimationFrame(loop)

        return () => {
            cancelAnimationFrame(animationFrame)
            clearTimeout(openAnyway)
            hurriedBy.forEach((event) => window.removeEventListener(event, hurry))
            document.documentElement.classList.remove('is-opening')
            page.style.transform = page.style.transformOrigin = ''
            openingSky.open = openingSky.cleared = 1
        }
    }, [])

    return (
        <div className="opening" aria-hidden="true">
            <svg>
                <path ref={coverRef} className="opening-cover" />
                <path ref={stringRef} className="opening-string" />
                <path ref={windingRef} className="opening-winding" />
            </svg>
            <div ref={nameRef} className="opening-name">Made by <span>Erik</span></div>
        </div>
    )
}
