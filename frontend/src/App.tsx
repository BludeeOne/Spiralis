/* App.tsx - page displayer */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Listen from './pages/Listen'
import { Home } from './pages/Home'

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/listen" element={<Listen />} />
            </Routes>
        </BrowserRouter>
    )
}