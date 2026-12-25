/** AccountLink.tsx — the way to sign in, or once you are, who is signed in */
import { Link, useLocation } from 'react-router-dom'
import { useAccount } from '../../session/account'

interface Props {
  className?: string
  sentence?: boolean // "Signed in as Erik", where the name alone wouldn't explain itself
}

export function AccountLink({ className, sentence = false }: Props) {
  const { user } = useAccount()
  const { pathname, hash } = useLocation()

  // it keeps its place, but doesn't say "Sign in" to someone who is
  if (user === undefined) return <Link to="/login" className={className} style={{ visibility: 'hidden' }}>Sign in</Link>
  // signing in brings you back to this page
  if (!user) return <Link to="/login" state={{ from: pathname + hash }} className={className}>Sign in</Link>

  return (
    <Link to="/login" className={className} aria-label={`Signed in as ${user.username}`}>
      {sentence ? `Signed in as ${user.username}` : user.username}
    </Link>
  )
}
