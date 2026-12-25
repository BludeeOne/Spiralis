/** Welcome.tsx — the home page on a phone: a haze that curls into the spiral, and one way in */
import { Link } from 'react-router-dom'

import { AccountLink } from '../shared/AccountLink'
import { HazeSpiral } from './HazeSpiral'

export function Welcome() {
    return (
        <main className="welcome">
            <HazeSpiral />
            <h1><span>Welcome to</span> Spiralis</h1>

            <Link to="/listen" className="welcome-start">Get started</Link>
            <AccountLink className="welcome-sign-in" sentence />
        </main>
    )
}
