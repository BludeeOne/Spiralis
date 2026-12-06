
import { Link } from 'react-router-dom'

export function NavBar() {
    return (
        <nav className="nav">
            <Link to="/" className="nav-logo">Spiralis</Link>

            <div className="nav-links">
                <a href="#">How it works</a>
                <a href="#">About</a>
                <Link to="/login" className="cta">Sign in</Link>
            </div>
        </nav>
    )
}
