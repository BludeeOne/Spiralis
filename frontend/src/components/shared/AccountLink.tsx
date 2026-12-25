/** AccountLink.tsx — the way to sign in, or once you are, the way to your songs */
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAccount } from '../../session/account'

interface Props {
  className?: string
  sentence?: boolean // "Signed in as Erik", for a page with room to say so
}

export function AccountLink({ className, sentence = false }: Props) {
  const { user } = useAccount()
  const { pathname, hash } = useLocation()

  // it keeps its place, but doesn't say "Sign in" to someone who is
  if (user === undefined) return <Link to="/login" className={className} style={{ visibility: 'hidden' }}>Sign in</Link>
  // signing in brings you back to this page
  if (!user) return <Link to="/login" state={{ from: pathname + hash }} className={className}>Sign in</Link>

  return (
    <NavLink to="/songs" className={className} aria-label={sentence ? `Signed in as ${user.username}, your songs` : undefined}>
      {sentence ? `Signed in as ${user.username}` : 'Your songs'}
    </NavLink>
  )
}
