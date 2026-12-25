
/* App.tsx - page displayer */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Listen from './pages/Listen'
import ChordBook from './pages/ChordBook'
import Songs from './pages/Songs'
import { Home } from './pages/Home'
import { AccountProvider } from './session/account'
import { NavBar } from './components/shared/NavBar'
import  Login  from './pages/login'

export default function App() {
    return (
        <BrowserRouter>
            <AccountProvider>
                <NavBar />

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/listen" element={<Listen />} />
                    <Route path="/chords" element={<ChordBook />} />
                    <Route path="/songs" element={<Songs />} />
                    <Route path="/login" element={<Login />} />
                </Routes>
            </AccountProvider>
        </BrowserRouter>
    )
}
