/** AccountLink.tsx — the way to sign in, or once you are, your name, which leads to your songs */
import { Link, useLocation } from 'react-router-dom'
import { useAccount } from '../../session/account'

interface Props {
  className?: string
  sentence?: boolean // "Signed in as Erik", where the name alone wouldn't explain itself
}

export function AccountLink({ className, sentence = false }: Props) {
  const { user } = useAccount()
  const { pathname, hash, state } = useLocation()

  // it keeps its place, but doesn't say "Sign in" to someone who is
  if (user === undefined) return <Link to="/login" className={className} style={{ visibility: 'hidden' }}>Sign in</Link>
  // signing in brings you back to this page
  const back = pathname === '/login' ? state : { from: pathname + hash }
  if (!user) return <Link to="/login" state={back} className={className}>Sign in</Link>

  return (
    <Link to="/songs" className={className} aria-label={`${user.username}, your songs`}>
      {sentence ? `Signed in as ${user.username}` : user.username}
    </Link>
  )
}
