
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAccount } from '../session/account'

export default function Login() {
    const navigate = useNavigate()
    const from: string = useLocation().state?.from ?? '/' // the page that sent you here
    const { user, login, signup, logout } = useAccount()

    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [loginValue, setLoginValue] = useState('')
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)

        try {
            if (mode === 'login') {
                await login(loginValue, password)
            } else {
                await signup(username, email, password)
            }

            navigate(from === '/login' ? '/' : from, { replace: true })
        } catch (err) {
            setError((err as Error).message)
        }
    }

    const toggleMode = () => {
        setMode(mode === 'login' ? 'signup' : 'login')
        setError(null)
    }

    const handleSignOut = async () => {
        setError(null)

        try {
            await logout()
            setPassword('')
        } catch (err) {
            setError((err as Error).message)
        }
    }

    // the server hasn't said yet which of the two this page is
    if (user === undefined) return null

    if (user) {
        return (
            <div className="app">
                <main className="auth-panel">
                    <h1>{user.username}</h1>
                    <p className="sub">Signed in as {user.email}</p>

                    {error && <p className="auth-error" role="alert">{error}</p>}

                    <button className="cta auth-submit" type="button" onClick={handleSignOut}>Sign out</button>
                </main>
            </div>
        )
    }

    return (
        <div className="app">
            <main className="auth-panel">
                <h1>{mode === 'login' ? 'Welcome back' : 'Create an account'}</h1>

                <p className="sub">
                    {mode === 'login'
                        ? 'Sign in to continue exploring music.'
                        : 'Join Spiralis and start exploring.'}
                </p>

                <form onSubmit={handleSubmit}>
                    {mode === 'signup' && (
                        <>
                            <label htmlFor="username">Username</label>
                            <input
                                id="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                minLength={3}
                                maxLength={32}
                                required
                            />
                            <p className="auth-hint">Username must be 3–32 characters.</p>

                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </>
                    )}

                    {mode === 'login' && (
                        <>
                            <label htmlFor="login">Username or email</label>
                            <input
                                id="login"
                                value={loginValue}
                                onChange={(e) => setLoginValue(e.target.value)}
                                required
                            />
                        </>
                    )}

                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={8}
                        required
                    />
                    <p className="auth-hint">Password must be at least 8 characters.</p>

                    {error && <p className="auth-error" role="alert">{error}</p>}

                    <button className="cta auth-submit" type="submit">
                        {mode === 'login' ? 'Sign in' : 'Create account'}
                    </button>
                </form>

                <button className="auth-toggle" type="button" onClick={toggleMode}>
                    {mode === 'login'
                        ? 'No account? Create one'
                        : 'Already have an account? Sign in'}
                </button>
            </main>
        </div>
    )
}
