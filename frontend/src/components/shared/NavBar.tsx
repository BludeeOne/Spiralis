
import { Link } from 'react-router-dom'

export function NavBar() {
    return (
        <nav className="nav">
            <Link to="/" className="nav-logo">Spiralis</Link>

            <div className="nav-links">
                <Link to="/login" className="cta">Sign in</Link>
            </div>
        </nav>
    )
}
