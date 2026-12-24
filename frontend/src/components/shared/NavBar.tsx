
import { Link, useLocation } from 'react-router-dom'

export function NavBar() {
    // these pages have their own look, see home.css and listen.css
    const look = { '/': 'nav nav-home', '/listen': 'nav nav-listen' }[useLocation().pathname] ?? 'nav'

    return (
        <nav className={look}>
            <Link to="/" className="nav-logo">Spiralis</Link>

            <div className="nav-links">
                <Link to="/login" className="cta">Sign in</Link>
            </div>
        </nav>
    )
}
