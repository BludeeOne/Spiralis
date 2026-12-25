/** tour.ts — whether this browser has already shown the tour of the Listen page */
const STORAGE_KEY = 'tour'

export function tourSeen() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'seen'
  } catch {
    return true // it couldn't be remembered, so it would come back on every visit
  }
}

export function rememberTour() {
  try {
    localStorage.setItem(STORAGE_KEY, 'seen')
  } catch {
    // the browser may not allow saving
  }
}
