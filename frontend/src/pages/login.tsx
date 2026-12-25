/** login.tsx — sign in or make an account, then back to the page you came from */
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { HazeSpiral } from '../components/home/HazeSpiral'
import { useAccount } from '../session/account'
import './home.css'
import './login.css'

export default function Login() {
    const from: string = useLocation().state?.from ?? '/' // the page that sent you here
    const { user, login, signup } = useAccount()

    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [loginValue, setLoginValue] = useState('')
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)

    const isNew = mode === 'signup'

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        setError(null)

        try {
            await (isNew ? signup(username, email, password) : login(loginValue, password))
        } catch (err) {
            setError((err as Error).message)
        }
    }

    const toggleMode = () => {
        setMode(isNew ? 'login' : 'signup')
        setError(null)
    }

    // the server hasn't said yet whether someone is signed in
    if (user === undefined) return null

    // signed in, just now or already: back to where you were
    if (user) return <Navigate to={from} replace />

    return (
        <div className="home">
            <main className="sign-in">
                <HazeSpiral spot="signIn" />

                <form onSubmit={handleSubmit}>
                    <h1>{isNew ? 'Join Spiralis' : 'Welcome back'}</h1>

                    {isNew ? (
                        <>
                            <label>
                                Username, 3 to 32 characters
                                <input value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={32}
                                    autoComplete="username" autoCapitalize="none" spellCheck={false} required />
                            </label>
                            <label>
                                Email
                                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                            </label>
                        </>
                    ) : (
                        <label>
                            Username or email
                            <input value={loginValue} onChange={(e) => setLoginValue(e.target.value)}
                                autoComplete="username" autoCapitalize="none" spellCheck={false} required />
                        </label>
                    )}

                    <label>
                        {isNew ? 'Password, at least 8 characters' : 'Password'}
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={isNew ? 8 : undefined}
                            autoComplete={isNew ? 'new-password' : 'current-password'} required />
                    </label>

                    {error && <p className="sign-in-error" role="alert">{error}</p>}

                    <button className="sign-in-submit">{isNew ? 'Create account' : 'Sign in'}</button>

                    <button className="sign-in-switch" type="button" onClick={toggleMode}>
                        {isNew ? 'Have an account?' : 'New here?'} <span>{isNew ? 'Sign in' : 'Create an account'}</span>
                    </button>
                </form>
            </main>
        </div>
    )
}
