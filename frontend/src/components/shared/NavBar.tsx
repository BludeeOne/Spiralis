
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AccountLink } from './AccountLink'

export function NavBar() {
    const { pathname } = useLocation()
    // these pages have their own look, see home.css and listen.css
    const look = { '/': 'nav nav-home', '/listen': 'nav nav-listen', '/songs': 'nav nav-listen', '/chords': 'nav nav-listen', '/login': 'nav nav-home nav-login' }[pathname] ?? 'nav'

    return (
        <nav className={look}>
            <Link to="/" className="nav-logo">Spiralis</Link>

            {pathname !== '/login' && (
                <div className="nav-links">
                    {look.includes('nav-listen') && <NavLink to="/chords" className="cta">Chord book</NavLink>}
                    <AccountLink className="cta account-link" />
                </div>
            )}
        </nav>
    )
}
