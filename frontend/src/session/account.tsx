/** account.tsx — who is signed in, for every page. undefined while the server hasn't said yet, null when nobody is */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import * as api from '../api'
import type { User } from '../types'

const Account = createContext<{ user: User | null | undefined; setUser: (user: User | null) => void } | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>()

  useEffect(() => {
    // the page works without an account, so a server that can't be reached reads as signed out
    const found = (who: User | null) => setUser((now) => now === undefined ? who : now) // a sign in meanwhile is newer
    api.getMe().then(found, () => found(null))
  }, [])

  return <Account.Provider value={{ user, setUser }}>{children}</Account.Provider>
}

export function useAccount() {
  const account = useContext(Account)
  if (!account) throw new Error('useAccount needs an AccountProvider around it')
  const { user, setUser } = account

  return {
    user,
    login: async (login: string, password: string) => setUser(await api.login(login, password)),
    signup: async (username: string, email: string, password: string) => setUser(await api.signup(username, email, password)),
    logout: async () => {
      await api.logout()
      setUser(null)
    },
  }
}
