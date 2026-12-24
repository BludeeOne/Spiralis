/** Welcome.tsx — the home page on a phone: a haze that curls into the spiral, and one way in */
import { Link } from 'react-router-dom'

import { HazeSpiral } from './HazeSpiral'

export function Welcome() {
    return (
        <main className="welcome">
            <HazeSpiral />
            <h1><span>Welcome to</span> Spiralis</h1>

            <Link to="/listen" className="welcome-start">Get started</Link>
            <Link to="/login" className="welcome-sign-in">Sign in</Link>
        </main>
    )
}
