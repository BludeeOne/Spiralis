type Scene = {
    // Runs first and again whenever the element changes size.
    resize?: () => void
    // `still` is true when the visitor asked for less motion: draw one finished picture.
    draw: (seconds: number, still: boolean) => void
    // Shortest time between two frames, in milliseconds.
    frameGap?: () => number
}

// How much of the way to its target an eased value moves in `elapsed` seconds.
// It covers about two thirds of the distance in `duration` seconds, at any frame rate.
export const easeStep = (elapsed: number, duration: number) => 1 - Math.exp(-elapsed / duration)

// Animates an element only while it is on screen, and holds it still
// under the "reduce motion" setting. Returns a function that stops it.
export const playWhileVisible = (element: Element, { resize, draw, frameGap = () => 0 }: Scene) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animationFrame = 0
    let lastFrame = -Infinity
    let visible = false

    const loop = (time: number) => {
        animationFrame = requestAnimationFrame(loop)

        // The spare millisecond keeps a 60 Hz screen from skipping one frame too many.
        if (time - lastFrame < frameGap() - 1) return

        lastFrame = time
        draw(time / 1000, false)
    }

    const update = () => {
        cancelAnimationFrame(animationFrame)
        if (reducedMotion.matches) draw(0, true)
        else if (visible) animationFrame = requestAnimationFrame(loop)
    }

    const resizeObserver = new ResizeObserver(() => {
        resize?.()
        update()
    })
    const visibilityObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        update()
    })

    resizeObserver.observe(element)
    visibilityObserver.observe(element)
    reducedMotion.addEventListener('change', update)

    return () => {
        cancelAnimationFrame(animationFrame)
        resizeObserver.disconnect()
        visibilityObserver.disconnect()
        reducedMotion.removeEventListener('change', update)
    }
}
