
/* App.tsx - page displayer */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Listen from './pages/Listen'
import { Home } from './pages/Home'
import { NavBar } from './components/NavBar'

export default function App() {
    return (
        <BrowserRouter>
            <NavBar />

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/listen" element={<Listen />} />
            </Routes>
        </BrowserRouter>
    )
}
