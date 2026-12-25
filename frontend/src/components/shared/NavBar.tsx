
import { Link, useLocation } from 'react-router-dom'
import { AccountLink } from './AccountLink'

export function NavBar() {
    // these pages have their own look, see home.css and listen.css
    const look = { '/': 'nav nav-home', '/listen': 'nav nav-listen', '/songs': 'nav nav-listen' }[useLocation().pathname] ?? 'nav'

    return (
        <nav className={look}>
            <Link to="/" className="nav-logo">Spiralis</Link>

            <div className="nav-links">
                <AccountLink className="cta account-link" />
            </div>
        </nav>
    )
}
