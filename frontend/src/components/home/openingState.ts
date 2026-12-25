/** openingState.ts — whether the home page still has to open, and how far the opening is for the sky behind it */

const PLAYED = 'spiralis-opening-played'

// Read by the stars and the haze each time they draw. 1 is the finished page.
export const openingSky = { open: 1, cleared: 1 }

// Once per tab: not again after a reload or on the way back from another page. It also stays
// away from links to a part of the page, and from people who asked for less motion.
export const shouldOpen = () => {
    if (window.location.hash || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false

    try {
        return !sessionStorage.getItem(PLAYED)
    } catch {
        return false // storage is blocked, so it would play every time
    }
}

export const markOpened = () => {
    try {
        sessionStorage.setItem(PLAYED, 'yes')
    } catch {
        // nothing to remember it in
    }
}
