
import { Link, useLocation } from 'react-router-dom'

export function NavBar() {
    // the home page has its own look, see home.css
    const isHome = useLocation().pathname === '/'

    return (
        <nav className={isHome ? 'nav nav-home' : 'nav'}>
            <Link to="/" className="nav-logo">Spiralis</Link>

            <div className="nav-links">
                <Link to="/login" className="cta">Sign in</Link>
            </div>
        </nav>
    )
}
